export function validateAcademyProgrammePayment(payment, stored, expectedUserId) {
  if (payment.status !== "success") throw new Error("Programme payment is not successful.");
  if (String(payment.currency).toUpperCase() !== "KES") throw new Error("Programme payment must be in KES.");
  if (!payment.reference || payment.reference !== stored.providerReference) throw new Error("Programme payment reference does not match.");
  if (stored.provider !== "PAYSTACK") throw new Error("Programme payment provider does not match.");
  if (expectedUserId && stored.userId !== expectedUserId) throw new Error("This payment belongs to another member.");
  if (Number(stored.amount) !== 1500) throw new Error("Saved Computer & Digital Skills package fee must be KSh 1,500.");
  const metadata = payment.metadata ?? {};
  const enrollment = stored.programmeEnrollment;
  if (metadata.purpose !== "COREVIA_ACADEMY_PROGRAMME") throw new Error("Payment purpose is not a Corevia Academy programme.");
  if (
    metadata.userId !== stored.userId ||
    metadata.programmeId !== enrollment.programmeId ||
    metadata.programmeEnrollmentId !== stored.programmeEnrollmentId ||
    Number(metadata.mappingVersion) !== enrollment.mappingVersion
  ) {
    throw new Error("Programme payment metadata does not match the saved enrolment.");
  }
  if (Number(payment.amount) !== Math.round(Number(stored.amount) * 100)) {
    throw new Error("Programme payment amount does not match the package fee.");
  }
  return true;
}
