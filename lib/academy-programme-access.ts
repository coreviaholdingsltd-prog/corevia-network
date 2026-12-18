import { prisma } from "@/lib/prisma";
import { ACADEMY_COURSES, findAcademyCourse } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import { COMPUTER_DIGITAL_PROGRAMME, COMPUTER_DIGITAL_TOPIC_IDS, isComputerDigitalProgrammeCourse } from "@/lib/academy-programme-catalog";

const PROGRAMME_ID = "computer-digital";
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
    },
  });

  // Completed learning records and individual enrolments remain valid.
  // Programme-created active child records require the parent entitlement to
  // remain active; pending individual payments are never overwritten.
  if (existing) {
    if (existing.status === "COMPLETED") return existing;
    if (existing.status !== "ACTIVE") return null;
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

  const programme = await prisma.academyProgrammeEnrollment.findFirst({
    where: { userId, programmeId: PROGRAMME_ID, status: "ACTIVE" },
  }).catch((error: unknown) => {
    // A not-yet-applied additive migration must fail closed, not interrupt
    // access for existing individually enrolled learners.
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") return null;
    throw error;
  });
  if (!programme || programme.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion) return null;

  // Keep the five stages sequential. A parent package does not bypass the
  // subject's prerequisite completion requirements.
  if (course.prerequisiteCourseId) {
    const prerequisite = await prisma.academyEnrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: course.prerequisiteCourseId,
        },
      },
      select: { status: true },
    });
    if (prerequisite?.status !== "COMPLETED") return null;
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const currentParent = await tx.academyProgrammeEnrollment.findUnique({
        where: { id: programme.id },
        select: { status: true, mappingVersion: true },
      });
      if (
        currentParent?.status !== "ACTIVE" ||
        currentParent.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion
      ) return null;

      const concurrent = await tx.academyEnrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
        include: {
          programmeAccessGrant: {
            include: {
              programmeEnrollment: { select: { status: true, mappingVersion: true } },
            },
          },
        },
      });
      if (concurrent) {
        if (concurrent.status === "COMPLETED") return concurrent;
        if (concurrent.status !== "ACTIVE") return null;
        if (!concurrent.programmeAccessGrant) return concurrent;
        const concurrentParent = concurrent.programmeAccessGrant.programmeEnrollment;
        return concurrentParent.status === "ACTIVE" &&
          concurrentParent.mappingVersion === COMPUTER_DIGITAL_PROGRAMME.mappingVersion
          ? concurrent
          : null;
      }

      const child = await tx.academyEnrollment.create({
        data: {
          userId,
          courseId,
          status: "ACTIVE",
          amountPaid: 0,
        },
      });
      await tx.academyProgrammeAccessGrant.create({
        data: {
          programmeEnrollmentId: programme.id,
          courseId,
          childEnrollmentId: child.id,
        },
      });
      return child;
    });
  } catch (error) {
    // A parallel first access may win the unique user/course or grant insert.
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const winner = await prisma.academyEnrollment.findUnique({
        where: { userId_courseId: { userId, courseId } },
      });
      return winner && (winner.status === "ACTIVE" || winner.status === "COMPLETED")
        ? winner
        : null;
    }
    throw error;
  }
}
