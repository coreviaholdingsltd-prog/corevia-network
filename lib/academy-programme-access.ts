import { prisma } from "@/lib/prisma";
import { ACADEMY_COURSES, findAcademyCourse } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import { COMPUTER_DIGITAL_PROGRAMME, COMPUTER_DIGITAL_TOPIC_IDS, isComputerDigitalProgrammeCourse } from "@/lib/academy-programme-catalog";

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

  // Stage-scoped entitlement implementation is required before new programme access can be granted.
  return null;
}
