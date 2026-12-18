import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveComputerDigitalStage,
  validateAcademyProgrammeStagePayment,
} from "../lib/academy-programme-stage-payment-guard.mjs";

test("resolves stage identity only for historical learning records", () => {
  assert.deepEqual(resolveComputerDigitalStage("computer-office-skills-certificate", "computer-office-skills"), {
    subjectId: "computer-office-skills", stage: "Certificate",
  });
  assert.deepEqual(resolveComputerDigitalStage("computer-office-skills-phd", "computer-office-skills"), {
    subjectId: "computer-office-skills", stage: "PhD",
  });
  assert.equal(resolveComputerDigitalStage("computer-office-skills", "computer-office-skills"), null);
  assert.equal(resolveComputerDigitalStage("computer-office-skills-other", "computer-office-skills"), null);
});

test("rejects every new stage-specific payment while preserving legacy records", () => {
  assert.throws(
    () => validateAcademyProgrammeStagePayment({}, {}, "member-1"),
    /one KSh 1,500 package across all five stages/,
  );
});
