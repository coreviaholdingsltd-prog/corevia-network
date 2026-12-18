/**
 * Stage identity is retained only to resolve historical learning records.
 * Stage-specific prices and new stage payments are retired. The supported
 * product is one KSh 1,500 package across all five stages.
 */
export const COMPUTER_DIGITAL_STAGE_KEYS = Object.freeze([
  "Certificate",
  "Diploma",
  "Degree",
  "Masters",
  "PhD",
]);

export function resolveComputerDigitalStage(courseId, pathwayId) {
  const subjectId = typeof pathwayId === "string" && pathwayId.trim()
    ? pathwayId.trim()
    : String(courseId ?? "");
  const id = String(courseId ?? "");
  const suffix = id.startsWith(subjectId + "-") ? id.slice(subjectId.length + 1) : "";
  const match = COMPUTER_DIGITAL_STAGE_KEYS.find((stage) => stage.toLowerCase() === suffix);
  return match ? { subjectId, stage: match } : null;
}

export function validateAcademyProgrammeStagePayment(..._legacyArguments) {
  throw new Error("Separate stage payments are retired. Computer & Digital Skills uses one KSh 1,500 package across all five stages.");
}
