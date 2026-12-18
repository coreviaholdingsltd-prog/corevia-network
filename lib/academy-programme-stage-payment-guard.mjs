export const COMPUTER_DIGITAL_STAGE_FEES_KSH = Object.freeze({
  Certificate: 1500,
  Diploma: 3500,
  Degree: 7500,
  Masters: 12500,
  PhD: 20000,
});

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
  return match ? { subjectId, stage: match, amountKsh: COMPUTER_DIGITAL_STAGE_FEES_KSH[match] } : null;
}

export function validateAcademyProgrammeStagePayment(payment, stored, expectedUserId) {
  if (payment.status !== "success") throw new Error("Programme stage payment is not successful.");
  if (String(payment.currency).toUpperCase() !== "KES") throw new Error("Programme stage payment must be in KES.");
  if (!payment.reference || payment.reference !== stored.providerReference) throw new Error("Programme stage payment reference does not match.");
  if (stored.provider !== "PAYSTACK") throw new Error("Programme stage payment provider does not match.");
  if (expectedUserId && stored.userId !== expectedUserId) throw new Error("This payment belongs to another member.");
  const metadata = payment.metadata ?? {};
  const enrollment = stored.stageEnrollment;
  if (!enrollment) throw new Error("Programme stage enrolment was not found.");
  if (enrollment.userId && enrollment.userId !== stored.userId) throw new Error("Stage enrolment owner does not match the payment owner.");
  if (metadata.purpose !== "COREVIA_ACADEMY_PROGRAMME_STAGE") throw new Error("Payment purpose is not a Corevia Academy programme stage.");
  if (
    metadata.userId !== stored.userId ||
    metadata.programmeId !== enrollment.programmeId ||
    metadata.stageEnrollmentId !== stored.stageEnrollmentId ||
    metadata.stage !== enrollment.stage ||
    Number(metadata.mappingVersion) !== enrollment.mappingVersion
  ) throw new Error("Programme stage payment metadata does not match the saved enrolment.");
  const expectedAmount = COMPUTER_DIGITAL_STAGE_FEES_KSH[enrollment.stage];
  if (!expectedAmount || Number(stored.amount) !== expectedAmount) throw new Error("Saved programme stage fee is invalid.");
  if (Number(payment.amount) !== Math.round(expectedAmount * 100)) throw new Error("Programme stage payment amount does not match the stage fee.");
  return true;
}
