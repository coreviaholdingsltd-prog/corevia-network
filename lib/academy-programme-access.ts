import { prisma } from "@/lib/prisma";
import { ACADEMY_COURSES, findAcademyCourse } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import { COMPUTER_DIGITAL_PROGRAMME, COMPUTER_DIGITAL_TOPIC_IDS, isComputerDigitalProgrammeCourse } from "@/lib/academy-programme-catalog";
import { resolveComputerDigitalStage } from "@/lib/academy-programme-stage-payment-guard.mjs";

const computerDigitalTopicSet = new Set<string>(COMPUTER_DIGITAL_TOPIC_IDS);

const publishedSubjects = ACADEMY_COURSES
  .filter((course) => course.published && !course.isProgrammeStage && computerDigitalTopicSet.has(course.id) && !isRetiredDuplicateAcademyCourse(course.id))
  .map((course) => getAcademyCourseForLearning(course.id) ?? course);

const programmeStageById = new Map(
  buildAcademyPathwayCourses(publishedSubjects).map((course) => [course.id, course] as const),
);

export function getComputerDigitalProgrammeCourse(courseId: string) {
  return getAcademyCourseForLearning(courseId) ?? programmeStageById.get(courseId) ?? findAcademyCourse(courseId);
}

/**
 * Resolves access without changing historical enrolments. A paid parent
 * programme may create a zero-value child learning record on first access;
 * all progress and completion data still belong to that original child ID.
 */
export async function getComputerDigitalLearningEnrollment(
  userId: string,
  courseId: string,
) {
  const existing = await prisma.academyEnrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    include: {
      programmeAccessGrant: {
        include: {
          programmeEnrollment: { select: { status: true, mappingVersion: true } },
        },
      },
      stageProgrammeEnrollment: { select: { status: true, mappingVersion: true } },
    },
  });

  // Completed learning records and individual enrolments remain valid.
  // Programme-created active child records require the parent entitlement to
  // remain active; pending individual payments are never overwritten.
  if (existing) {
    if (existing.status === "COMPLETED") return existing;
    if (existing.status !== "ACTIVE") return null;
    if (existing.stageProgrammeEnrollment) {
      return ["ACTIVE", "COMPLETED"].includes(existing.stageProgrammeEnrollment.status) && existing.stageProgrammeEnrollment.mappingVersion === 2
        ? existing
        : null;
    }
    if (!existing.programmeAccessGrant) return existing;
    const parent = existing.programmeAccessGrant.programmeEnrollment;
    return parent.status === "ACTIVE" && parent.mappingVersion === COMPUTER_DIGITAL_PROGRAMME.mappingVersion
      ? existing
      : null;
  }

  // The retired OneDrive duplicate is already consolidated into Computer Basics & Microsoft 365.
  // Keep historical access above, but never mint a second parent-package child record for it.
  if (isRetiredDuplicateAcademyCourse(courseId)) return null;

  const course = getComputerDigitalProgrammeCourse(courseId);
  if (!course || !course.published || !isComputerDigitalProgrammeCourse(course.id, course.pathwayId)) {
    return null;
  }

  const stageMapping = resolveComputerDigitalStage(course.id, course.pathwayId);
  if (!stageMapping || !computerDigitalTopicSet.has(stageMapping.subjectId)) return null;

  const stageEnrollment = await prisma.academyProgrammeStageEnrollment.findUnique({
    where: {
      userId_programmeId_stage: {
        userId,
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
        stage: stageMapping.stage as "Certificate" | "Diploma" | "Degree" | "Masters" | "PhD",
      },
    },
  });
  if (
    !stageEnrollment ||
    !["ACTIVE", "COMPLETED"].includes(stageEnrollment.status) ||
    stageEnrollment.mappingVersion !== 2
  ) return null;

  // A later-stage payment never bypasses the previous stage's completion.
  if (course.prerequisiteCourseId) {
    const prerequisite = await prisma.academyEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.prerequisiteCourseId } },
      include: { completion: true },
    });
    if (prerequisite?.status !== "COMPLETED" || !prerequisite.completion) return null;
  }

  return prisma.academyEnrollment.upsert({
    where: { userId_courseId: { userId, courseId: course.id } },
    create: {
      userId,
      courseId: course.id,
      status: "ACTIVE",
      amountPaid: 0,
      stageProgrammeEnrollmentId: stageEnrollment.id,
    },
    update: {
      status: "ACTIVE",
      stageProgrammeEnrollmentId: stageEnrollment.id,
    },
  });
}


/**
 * Materialise only child learning records covered by a verified stage
 * entitlement. Later stages are withheld until each subject's prior stage
 * has a recorded completion. Existing child IDs and progress are untouched.
 */
export async function syncComputerDigitalStageLearningEnrollments(userId: string) {
  const stageEnrollments = await prisma.academyProgrammeStageEnrollment.findMany({
    where: {
      userId,
      programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
      status: { in: ["ACTIVE", "COMPLETED"] },
      mappingVersion: 2,
    },
  });

  let createdOrUpdated = 0;
  for (const stageEnrollment of stageEnrollments) {
    const stageCourses = [...programmeStageById.values()].filter((course) => {
      const mapping = resolveComputerDigitalStage(course.id, course.pathwayId);
      return mapping?.stage === stageEnrollment.stage;
    });

    for (const course of stageCourses) {
      if (course.prerequisiteCourseId) {
        const prerequisite = await prisma.academyEnrollment.findUnique({
          where: { userId_courseId: { userId, courseId: course.prerequisiteCourseId } },
          include: { completion: true },
        });
        if (prerequisite?.status !== "COMPLETED" || !prerequisite.completion) continue;
      }

      const existingChild = await prisma.academyEnrollment.findUnique({
        where: { userId_courseId: { userId, courseId: course.id } },
        select: { id: true },
      });
      // Never reassign or rewrite an existing individual/legacy child record.
      if (existingChild) continue;

      await prisma.academyEnrollment.create({
        data: {
          userId,
          courseId: course.id,
          status: "ACTIVE",
          amountPaid: 0,
          stageProgrammeEnrollmentId: stageEnrollment.id,
        },
      });
      createdOrUpdated += 1;
    }
  }
  return { createdOrUpdated };
}

// Stage-scoped entitlement regression checks are run by the Academy CI workflow.
