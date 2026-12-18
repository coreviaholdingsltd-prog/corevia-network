import { prisma } from "@/lib/prisma";
import { ACADEMY_COURSES, findAcademyCourse } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import {
  COMPUTER_DIGITAL_PROGRAMME,
  COMPUTER_DIGITAL_TOPIC_IDS,
  isComputerDigitalProgrammeCourse,
} from "@/lib/academy-programme-catalog";
import { resolveComputerDigitalStage } from "@/lib/academy-programme-stage-payment-guard.mjs";

const computerDigitalTopicSet = new Set<string>(COMPUTER_DIGITAL_TOPIC_IDS);
const publishedSubjects = ACADEMY_COURSES
  .filter((course) => course.published && !course.isProgrammeStage && computerDigitalTopicSet.has(course.id) && !isRetiredDuplicateAcademyCourse(course.id))
  .map((course) => getAcademyCourseForLearning(course.id) ?? course);
const programmeStageCourses = buildAcademyPathwayCourses(publishedSubjects);
const programmeStageById = new Map(programmeStageCourses.map((course) => [course.id, course] as const));

export function getComputerDigitalProgrammeCourse(courseId: string) {
  return getAcademyCourseForLearning(courseId) ?? programmeStageById.get(courseId) ?? findAcademyCourse(courseId);
}

async function hasCompletedPrerequisite(userId: string, prerequisiteCourseId?: string | null) {
  if (!prerequisiteCourseId) return true;
  const prerequisite = await prisma.academyEnrollment.findUnique({
    where: { userId_courseId: { userId, courseId: prerequisiteCourseId } },
    include: { completion: true },
  });
  return prerequisite?.status === "COMPLETED" && Boolean(prerequisite.completion);
}

/**
 * Resolve one child topic-stage against the single verified parent package.
 * Existing individual and historical stage records remain untouched.
 */
export async function getComputerDigitalLearningEnrollment(userId: string, courseId: string) {
  const existing = await prisma.academyEnrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    include: {
      programmeAccessGrant: {
        include: { programmeEnrollment: { select: { status: true } } },
      },
      stageProgrammeEnrollment: { select: { status: true } },
    },
  });

  if (existing) {
    if (existing.status === "COMPLETED") return existing;
    if (existing.status !== "ACTIVE") return null;
    // Preserve previously verified individual or stage-specific access records.
    if (existing.stageProgrammeEnrollment) {
      return ["ACTIVE", "COMPLETED"].includes(existing.stageProgrammeEnrollment.status) ? existing : null;
    }
    if (!existing.programmeAccessGrant) return existing;
    return existing.programmeAccessGrant.programmeEnrollment.status === "ACTIVE" ? existing : null;
  }

  if (isRetiredDuplicateAcademyCourse(courseId)) return null;
  const course = getComputerDigitalProgrammeCourse(courseId);
  if (!course || !course.published || !isComputerDigitalProgrammeCourse(course.id, course.pathwayId)) return null;

  const stageMapping = resolveComputerDigitalStage(course.id, course.pathwayId);
  if (!stageMapping || !computerDigitalTopicSet.has(stageMapping.subjectId)) return null;

  const packageEnrollment = await prisma.academyProgrammeEnrollment.findUnique({
    where: {
      userId_programmeId: {
        userId,
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
      },
    },
  });
  if (
    !packageEnrollment ||
    packageEnrollment.status !== "ACTIVE" ||
    packageEnrollment.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion
  ) return null;

  if (!await hasCompletedPrerequisite(userId, course.prerequisiteCourseId)) return null;

  return prisma.$transaction(async (tx) => {
    const child = await tx.academyEnrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
    });
    if (child) return child;

    const created = await tx.academyEnrollment.create({
      data: {
        userId,
        courseId: course.id,
        status: "ACTIVE",
        amountPaid: 0,
      },
    });
    await tx.academyProgrammeAccessGrant.create({
      data: {
        programmeEnrollmentId: packageEnrollment.id,
        courseId: course.id,
        childEnrollmentId: created.id,
      },
    });
    return created;
  });
}

/**
 * Materialise topic-stage child records only from the verified single package.
 * Stage progression remains academic: a later stage is created only after its
 * prerequisite stage for that topic has a recorded completion.
 */
export async function syncComputerDigitalStageLearningEnrollments(userId: string) {
  const packageEnrollment = await prisma.academyProgrammeEnrollment.findUnique({
    where: {
      userId_programmeId: {
        userId,
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
      },
    },
  });
  if (
    !packageEnrollment ||
    packageEnrollment.status !== "ACTIVE" ||
    packageEnrollment.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion
  ) return { createdOrUpdated: 0 };

  let createdOrUpdated = 0;
  for (const course of programmeStageCourses) {
    if (!await hasCompletedPrerequisite(userId, course.prerequisiteCourseId)) continue;

    await prisma.$transaction(async (tx) => {
      const existing = await tx.academyEnrollment.findUnique({
        where: { userId_courseId: { userId, courseId: course.id } },
      });
      // Never reassign or rewrite an existing individual or legacy learning record.
      if (existing) return;

      const child = await tx.academyEnrollment.create({
        data: { userId, courseId: course.id, status: "ACTIVE", amountPaid: 0 },
      });
      await tx.academyProgrammeAccessGrant.create({
        data: {
          programmeEnrollmentId: packageEnrollment.id,
          courseId: course.id,
          childEnrollmentId: child.id,
        },
      });
      createdOrUpdated += 1;
    });
  }
  return { createdOrUpdated };
}
