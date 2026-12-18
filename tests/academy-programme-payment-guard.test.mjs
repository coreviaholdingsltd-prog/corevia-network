import test from "node:test";
import assert from "node:assert/strict";
import { validateAcademyProgrammePayment } from "../lib/academy-programme-payment-guard.mjs";

const stored = {
  provider: "PAYSTACK",
  providerReference: "CV-ACADEMY-PROGRAMME-TEST-001",
  userId: "member-1",
  programmeEnrollmentId: "programme-enrol-1",
  amount: 1500,
  programmeEnrollment: {
    programmeId: "computer-digital-five-stage-v3",
    mappingVersion: 3,
  },
};
const payment = {
  reference: stored.providerReference,
  amount: 150000,
  currency: "KES",
  status: "success",
  metadata: {
    purpose: "COREVIA_ACADEMY_PROGRAMME",
    userId: stored.userId,
    programmeId: stored.programmeEnrollment.programmeId,
    programmeEnrollmentId: stored.programmeEnrollmentId,
    mappingVersion: 3,
  },
};

test("accepts the single KSh 1,500 all-stage package payment", () => {
  assert.equal(validateAcademyProgrammePayment(payment, stored, stored.userId), true);
});

test("rejects unsuccessful, non-KES, or incorrect package amounts", () => {
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, status: "pending" }, stored), /not successful/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, currency: "USD" }, stored), /KES/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, amount: 149900 }, stored), /amount/);
});

test("rejects another member, wrong purpose, programme or parent enrolment", () => {
  assert.throws(() => validateAcademyProgrammePayment(payment, stored, "member-2"), /another member/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, metadata: { ...payment.metadata, purpose: "COREVIA_ACADEMY_COURSE" } }, stored), /purpose/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, metadata: { ...payment.metadata, programmeId: "other" } }, stored), /metadata/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, metadata: { ...payment.metadata, programmeEnrollmentId: "other" } }, stored), /metadata/);
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, metadata: { ...payment.metadata, mappingVersion: 2 } }, stored), /metadata/);
});

test("rejects any saved amount other than the single KSh 1,500 package", () => {
  assert.throws(() => validateAcademyProgrammePayment(payment, { ...stored, amount: 3500 }), /KSh 1,500/);
});

test("rejects mismatched references and providers", () => {
  assert.throws(() => validateAcademyProgrammePayment({ ...payment, reference: "attacker-ref" }, stored), /reference/);
  assert.throws(() => validateAcademyProgrammePayment(payment, { ...stored, provider: "OTHER" }), /provider/);
});
