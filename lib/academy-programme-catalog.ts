/**
 * Canonical topic mapping for the single Computer & Digital Skills programme.
 *
 * Catalogue/access mapping only: it does not create enrolments, charge
 * learners, rewrite historical course IDs, or change payment behaviour.
 */
export const COMPUTER_DIGITAL_PROGRAMME = {
  id: "computer-digital",
  title: "Computer & Digital Skills",
  entryPriceKsh: 1500, // Certificate-stage entry fee only; not an all-stage package price.
  mappingVersion: 2,
  checkoutEnabled: false, // Keep paid enrolment closed pending academic approval and end-to-end tests.
  stageFeesKsh: {
    Certificate: 1500,
    Diploma: 3500,
    Degree: 7500,
    Masters: 12500,
    PhD: 20000,
  },
  stages: [
    "Certificate",
    "Diploma",
    "Degree",
    "Masters",
    "Doctoral Research Preparation",
  ],
} as const;

/**
 * The 27 topics shown in the supplied Academy catalogue, plus four published
 * Computing Fundamentals / cloud-storage topics for the same digital shelf.
 *
 * Original subject IDs are retained so learner progress, assessments,
 * certificates and historic payments remain attached to their existing IDs.
 */
export const COMPUTER_DIGITAL_TOPIC_IDS = [
  "ai-literacy-responsible-use",
  "ai-literacy-basics",
  "computer-architecture-microprocessors",
  "computer-office-skills",
  "computer-engineering-design-testing",
  "computer-hardware-fundamentals",
  "computer-maintenance-it-support",
  "computer-networking-engineering",
  "computer-aided-design-cad-basics",
  "cybersecurity-online-safety",
  "cybersecurity-for-computer-technicians",
  "data-analysis-spreadsheet-skills",
  "desktop-publishing-and-layout",
  "digital-foundations",
  "digital-logic-boolean-design",
  "digital-marketing-social-media",
  "electronics-fundamentals-computer-engineering",
  "embedded-systems-microcontrollers",
  "freelancing-digital-careers",
  "google-workspace-productivity",
  "graphic-design-for-office-work",
  "libreoffice-productivity-suite",
  "onenote-digital-note-taking",
  "pdf-document-workflow",
  "power-bi-data-visualisation",
  "python-programming-fundamentals",
  "web-development-programming",
  "linux-command-line-essentials",
  "windows-operating-system-file-management",
  "software-installation-app-management",
  "cloud-storage-onedrive-sharepoint",
] as const;

const computerDigitalTopicIdSet = new Set<string>(COMPUTER_DIGITAL_TOPIC_IDS);

/**
 * Returns true for a parent topic course or a generated stage course.
 * pathwayId is the original subject ID used by buildAcademyPathwayCourses().
 */
export function isComputerDigitalProgrammeCourse(
  courseId: string,
  pathwayId?: string | null,
): boolean {
  return computerDigitalTopicIdSet.has(pathwayId || courseId);
}
