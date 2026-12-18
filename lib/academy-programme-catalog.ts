/**
 * Canonical mapping for the single Computer & Digital Skills package.
 * One KSh 1,500 package covers all 31 topics across all five progression stages.
 * Checkout stays closed until qualified academic approval.
 */
export const COMPUTER_DIGITAL_PROGRAMME = {
  id: "computer-digital-five-stage-v3",
  title: "Computer & Digital Skills",
  packagePriceKsh: 1500,
  entryPriceKsh: 1500,
  mappingVersion: 3,
  checkoutEnabled: false,
  stages: [
    "Certificate",
    "Diploma",
    "Degree",
    "Masters",
    "Doctoral Research Preparation",
  ],
} as const;

/**
 * Original topic IDs are retained so historical enrolments, payments,
 * assessments, progress and certificates remain attached to their records.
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

export function isComputerDigitalProgrammeCourse(
  courseId: string,
  pathwayId?: string | null,
): boolean {
  return computerDigitalTopicIdSet.has(pathwayId || courseId);
}
