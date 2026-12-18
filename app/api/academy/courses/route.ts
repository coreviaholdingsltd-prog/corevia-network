import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { ACADEMY_COURSES } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isAcademyCurriculumBackedCourse, isAcademyPilotCourse, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import { syncComputerDigitalStageLearningEnrollments } from "@/lib/academy-programme-access";
import { COMPUTER_DIGITAL_PROGRAMME } from "@/lib/academy-programme-catalog";
import { getSubjectCurriculum } from "@/lib/academy-subject-content";

export async function GET() {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to access Corevia Academy." }, { status: 401 });

    await syncComputerDigitalStageLearningEnrollments(user.id);

    const enrollments = await prisma.academyEnrollment.findMany({
      where: { userId: user.id },
      include: {
        lessonProgress: true,
        attempts: { orderBy: { createdAt: "desc" }, take: 1 },
        completion: true,
        programmeAccessGrant: {
          include: { programmeEnrollment: { select: { status: true, mappingVersion: true } } },
        },
        stageProgrammeEnrollment: { select: { status: true, mappingVersion: true } },
      },
    });

    // Legacy parent-package records are not stage-specific payment proof.
    // Preserve existing child enrolments, but do not use a parent payment to unlock every stage.
    const baseCourses = ACADEMY_COURSES
      .filter((course) => course.published && !course.isProgrammeStage && !isRetiredDuplicateAcademyCourse(course.id))
      .map((course) => getAcademyCourseForLearning(course.id) ?? course);
    // Keep already-enrolled learners on the retired course record for historical progress;
    // new catalogue discovery and enrolment use the consolidated canonical course.
    const legacyCourses = [...new Set(enrollments
      .filter((item) => isRetiredDuplicateAcademyCourse(item.courseId) && ["ACTIVE", "COMPLETED"].includes(item.status))
      .map((item) => item.courseId))]
      .map((courseId) => getAcademyCourseForLearning(courseId))
      .filter((course): course is NonNullable<typeof course> => !!course);
    const publishedCourses = [
      ...baseCourses,
      ...legacyCourses,
      ...buildAcademyPathwayCourses(baseCourses),
    ];
    const verifiedReferences = await prisma.academyAcademicReference.findMany({
      where: { courseId: { in: publishedCourses.map((course) => course.id) }, verified: true },
      select: { id: true, courseId: true, stageKey: true, title: true, authors: true, publication: true, publicationYear: true, url: true, doi: true, sourceType: true },
      orderBy: [{ publicationYear: "desc" }, { title: "asc" }],
    }).catch((error: unknown) => {
      // Keep the learner catalogue available during staged production migration.
      // References and reviewer workflows remain unavailable until the migration lands.
      if (error && typeof error === "object" && "code" in error && error.code === "P2021") {
        console.error("Academy reference table is not migrated yet; serving courses without reference records.");
        return [];
      }
      throw error;
    });

    const academicSignoffs = await prisma.academyAcademicSignoff.findMany({
      where: { courseId: { in: publishedCourses.map((course) => course.id) } },
      orderBy: [{ signedAt: "desc" }, { createdAt: "desc" }],
      select: { courseId: true, stageKey: true, decision: true, signedAt: true, createdAt: true },
    }).catch((error: unknown) => {
      // A partially applied Academy governance migration must not take down
      // the learner catalogue. Missing sign-off data always leaves paid stages
      // closed; it is never interpreted as approval.
      if (error && typeof error === "object" && "code" in error && error.code === "P2021") {
        console.error("Academy sign-off table is not migrated yet; paid programme stages remain closed.");
        return [];
      }
      throw error;
    });
    const courses = publishedCourses.map((course) => {
      const enrollment = enrollments.find((item) => item.courseId === course.id);
      const stageKey = String(course.programmeLevel ?? "FOUNDATION").toUpperCase().replace(/[^A-Z0-9]+/g, "_");
      const latestSignoff = academicSignoffs.find((item) => item.courseId === course.id && item.stageKey === stageKey);
      const verifiedReferenceCount = verifiedReferences.filter((item) => item.courseId === course.id && item.stageKey === stageKey).length;
      const pilotEnrollmentOpen = isAcademyPilotCourse(course.id);
      const curriculumBacked = !course.isProgrammeStage || isAcademyCurriculumBackedCourse(course.id);
      const academicApproved = !course.isProgrammeStage || (latestSignoff?.decision === "APPROVED" && verifiedReferenceCount >= 3);
      const paidShortCourse = !course.isProgrammeStage && course.priceKsh > 0;
      const enrollmentOpen =
        (academicApproved || pilotEnrollmentOpen) &&
        (!paidShortCourse || pilotEnrollmentOpen) &&
        curriculumBacked;
      const validExistingAccess = !!enrollment && (
        enrollment.status === "COMPLETED" ||
        (enrollment.status === "ACTIVE" && (
          (enrollment.stageProgrammeEnrollment
            ? ["ACTIVE", "COMPLETED"].includes(enrollment.stageProgrammeEnrollment.status) &&
              enrollment.stageProgrammeEnrollment.mappingVersion === 2
            : !enrollment.programmeAccessGrant ||
              (enrollment.programmeAccessGrant.programmeEnrollment.status === "ACTIVE" &&
                enrollment.programmeAccessGrant.programmeEnrollment.mappingVersion === COMPUTER_DIGITAL_PROGRAMME.mappingVersion))
        ))
      );
      const unlocked = validExistingAccess;
      const completedIds = new Set(enrollment?.lessonProgress.map((item) => item.lessonId) ?? []);
      const completedLessons = course.lessons.filter((lesson) => completedIds.has(lesson.id)).length;
      const latest = enrollment?.attempts[0];
      return {
        id: course.id,
        title: course.title,
        category: course.category,
        description: course.description,
        level: course.level,
        priceKsh: course.priceKsh,
        academicApproved,
        pilotEnrollmentOpen,
        curriculumBacked,
        enrollmentOpen,
        academicApprovalStatus: course.isProgrammeStage ? (academicApproved ? "APPROVED" : "IN_DEVELOPMENT") : "APPROVED",
        verifiedReferencesCount: verifiedReferenceCount,
        requiredVerifiedReferences: 3,
        enrolled: unlocked,
        enrollmentStatus: validExistingAccess ? enrollment?.status ?? null : null,
        isProgrammeStage: course.isProgrammeStage ?? false,
        pathwayId: course.pathwayId ?? null,
        programmeLevel: course.programmeLevel ?? null,
        programmeOrder: course.programmeOrder ?? null,
        prerequisiteCourseId: course.prerequisiteCourseId ?? null,
        prerequisiteTitle: course.prerequisiteCourseId ? publishedCourses.find((item) => item.id === course.prerequisiteCourseId)?.title ?? null : null,
        locked: course.prerequisiteCourseId
          ? !enrollments.some((item) => item.courseId === course.prerequisiteCourseId && item.status === "COMPLETED")
          : false,
        lessonsCount: course.lessons.length,
        questionsCount: course.questions.length,
        completedLessons,
        progressPercent: enrollment?.completion ? 100 : Math.round((completedLessons / course.lessons.length) * 100),
        lessons: (unlocked || curriculumBacked) ? course.lessons.map((lesson, lessonIndex) => {
          const businessUnit = course.id === "business-essentials" && !course.isProgrammeStage
            ? getSubjectCurriculum("business-essentials")?.[lessonIndex]
            : undefined;
          return {
            ...lesson,
            ...(businessUnit ? {
              content: [
                "LEARNING OUTCOME — " + businessUnit.outcome,
                "SUBJECT STUDY — " + businessUnit.study,
                "WORKED EXAMPLE — " + businessUnit.workedExample,
                "PRACTICAL TASK — " + businessUnit.practical,
                "EVIDENCE TO SUBMIT — " + businessUnit.evidence,
              ],
            } : {}),
            completed: unlocked && completedIds.has(lesson.id),
          };
        }) : [],
        questions: unlocked ? course.questions.map(({ id, prompt, options }) => ({ id, prompt, options })) : [],
        latestAttempt: latest ? { score: latest.score, totalQuestions: latest.totalQuestions, passed: latest.passed, createdAt: latest.createdAt } : null,
        completion: enrollment?.completion ? { certificateCode: enrollment.completion.certificateCode, issuedAt: enrollment.completion.issuedAt } : null,
        references: verifiedReferences.filter((reference) => {
          const stageKey = course.isProgrammeStage
            ? String(course.programmeLevel ?? "FOUNDATION").toUpperCase().replace(/[^A-Z0-9]+/g, "_")
            : "SHORT_COURSE";
          return reference.courseId === course.id && reference.stageKey === stageKey;
        }),
      };
    });

    return NextResponse.json({ status: true, user: { name: user.name }, courses });
  } catch (error) {
    console.error("Academy courses error:", error);
    return NextResponse.json({ error: "Unable to load Academy courses." }, { status: 500 });
  }
}
