import { findAcademyCourse } from "@/lib/academy-catalog";
import type { AcademyCourse } from "@/lib/academy-catalog";
import { getSubjectCurriculum } from "@/lib/academy-subject-content";

export const RETIRED_DUPLICATE_ACADEMY_COURSE_IDS = new Set([
  "cloud-storage-onedrive-sharepoint",
]);

// CEO-authorised paid pilot for this non-accredited Certificate completion course.
// This flag does not imply academic approval or verified references.
export const ACADEMY_PILOT_COURSE_IDS = new Set([
  "accounting-software-practice-certificate",
]);

export function isAcademyPilotCourse(courseId: string): boolean {
  return ACADEMY_PILOT_COURSE_IDS.has(courseId);
}

// A subject joins the initial programme cohort only when all six dedicated
// units contain the complete learning, practice and evidence fields.
export function isAcademyProgrammeSubjectReady(subjectId: string): boolean {
  const curriculum = getSubjectCurriculum(subjectId);
  return Array.isArray(curriculum) && curriculum.length === 6 && curriculum.every((unit) =>
    [unit.title, unit.outcome, unit.study, unit.workedExample, unit.practical, unit.evidence]
      .every((value) => typeof value === "string" && value.trim().length > 0),
  );
}

export function isRetiredDuplicateAcademyCourse(courseId: string): boolean {
  return RETIRED_DUPLICATE_ACADEMY_COURSE_IDS.has(courseId);
}

/**
 * Resolve the canonical learning record. The OneDrive & SharePoint short
 * course is consolidated into Computer Basics & Microsoft 365: retain its
 * original lesson IDs/content inside the canonical course so progress records
 * remain stable, while excluding the duplicate course card from new enrolment.
 */
export function getAcademyCourseForLearning(courseId: string): AcademyCourse | null {
  const course = findAcademyCourse(courseId);
  if (!course) return null;

  if (course.id !== "computer-office-skills") return course;

  const cloudCourse = findAcademyCourse("cloud-storage-onedrive-sharepoint");
  if (!cloudCourse) return course;

  const existingLessonIds = new Set(course.lessons.map((lesson) => lesson.id));
  const consolidatedLessons = cloudCourse.lessons.filter(
    (lesson) => !existingLessonIds.has(lesson.id),
  );

  return {
    ...course,
    description: `${course.description} Includes SharePoint team sites, shared libraries, permissions, synchronisation, version history and secure file recovery.`,
    lessons: [...course.lessons, ...consolidatedLessons],
  };
}
