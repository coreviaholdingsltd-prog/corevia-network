import test from "node:test";
import assert from "node:assert/strict";
import {
  COMPUTER_DIGITAL_STAGE_FEES_KSH,
  resolveComputerDigitalStage,
  validateAcademyProgrammeStagePayment,
} from "../lib/academy-programme-stage-payment-guard.mjs";

test("defines the approved fee independently for each stage", () => {
  assert.deepEqual(COMPUTER_DIGITAL_STAGE_FEES_KSH, {
    Certificate: 1500,
    Diploma: 3500,
    Degree: 7500,
    Masters: 12500,
    PhD: 20000,
  });
});

test("resolves only a matching generated course stage", () => {
  assert.deepEqual(resolveComputerDigitalStage("computer-office-skills-certificate", "computer-office-skills"), {
    subjectId: "computer-office-skills", stage: "Certificate", amountKsh: 1500,
  });
  assert.deepEqual(resolveComputerDigitalStage("computer-office-skills-phd", "computer-office-skills"), {
    subjectId: "computer-office-skills", stage: "PhD", amountKsh: 20000,
  });
  assert.equal(resolveComputerDigitalStage("computer-office-skills", "computer-office-skills"), null);
  assert.equal(resolveComputerDigitalStage("computer-office-skills-other", "computer-office-skills"), null);
});

const stored = {
  provider: "PAYSTACK",
  providerReference: "CV-ACADEMY-STAGE-TEST-001",
  userId: "member-1",
  stageEnrollmentId: "stage-enrol-1",
  amount: 3500,
  stageEnrollment: {
    userId: "member-1",
    programmeId: "computer-digital",
    stage: "Diploma",
    mappingVersion: 2,
  },
};
const payment = {
  reference: stored.providerReference,
  amount: 350000,
  currency: "KES",
  status: "success",
  metadata: {
    purpose: "COREVIA_ACADEMY_PROGRAMME_STAGE",
    userId: stored.userId,
    programmeId: stored.stageEnrollment.programmeId,
    stageEnrollmentId: stored.stageEnrollmentId,
    stage: "Diploma",
    mappingVersion: 2,
  },
};

test("accepts only a correctly priced and identified stage payment", () => {
  assert.equal(validateAcademyProgrammeStagePayment(payment, stored, stored.userId), true);
});

test("rejects wrong amount, stage, purpose, member, reference, currency or provider", () => {
  assert.throws(() => validateAcademyProgrammeStagePayment({ ...payment, amount: 150000 }, stored), /amount/);
  assert.throws(() => validateAcademyProgrammeStagePayment({ ...payment, metadata: { ...payment.metadata, stage: "Certificate" } }, stored), /metadata/);
  assert.throws(() => validateAcademyProgrammeStagePayment({ ...payment, metadata: { ...payment.metadata, purpose: "COREVIA_ACADEMY_PROGRAMME" } }, stored), /purpose/);
  assert.throws(() => validateAcademyProgrammeStagePayment(payment, stored, "member-2"), /another member/);
  assert.throws(() => validateAcademyProgrammeStagePayment({ ...payment, reference: "wrong" }, stored), /reference/);
  assert.throws(() => validateAcademyProgrammeStagePayment({ ...payment, currency: "USD" }, stored), /KES/);
  assert.throws(() => validateAcademyProgrammeStagePayment(payment, { ...stored, provider: "OTHER" }), /provider/);
  assert.throws(() => validateAcademyProgrammeStagePayment(payment, { ...stored, stageEnrollment: { ...stored.stageEnrollment, userId: "member-2" } }), /owner/);
  assert.throws(() => validateAcademyProgrammeStagePayment(payment, { ...stored, amount: 1500 }), /Saved programme stage fee/);
});
