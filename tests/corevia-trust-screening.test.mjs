import test from "node:test";
import assert from "node:assert/strict";
import { screenTrustSubmission } from "../lib/corevia-trust-screening.ts";

const base = {
  businessName: "Acme Services",
  contactName: "Jane Doe",
  contactEmail: "jane@example.co.ke",
  objective: "Promote a local retail service to more customers.",
  deliverables: "Create and deliver a clear marketing campaign.",
  successMetrics: "Measure qualified enquiries and completed sales.",
};

test("ordinary campaign brief passes content-risk screening without claiming identity verification", () => {
  const result = screenTrustSubmission(base);
  assert.equal(result.status, "CLEAR");
  assert.equal(result.score, 0);
  assert.deepEqual(result.signals, []);
});

test("credential harvesting is quarantined", () => {
  const result = screenTrustSubmission({ ...base, objective: "Ask every customer to send their password and OTP to our agent." });
  assert.equal(result.status, "QUARANTINED");
  assert.ok(result.signals.includes("CREDENTIAL_REQUEST"));
});

test("joining-fee and guaranteed-return claims are flagged", () => {
  const result = screenTrustSubmission({ ...base, deliverables: "Pay registration fee for guaranteed income and risk-free investment returns." });
  assert.equal(result.status, "QUARANTINED");
  assert.ok(result.signals.includes("UPFRONT_ACCESS_FEE"));
  assert.ok(result.signals.includes("GUARANTEED_RETURN_CLAIM"));
});

test("repeated submissions are escalated, not automatically declared fraudulent", () => {
  const result = screenTrustSubmission({ ...base, recentSubmissionsFromContact: 3 });
  assert.equal(result.status, "REVIEW");
  assert.ok(result.signals.includes("REPEATED_SUBMISSIONS"));
});

test("risk score is bounded", () => {
  const result = screenTrustSubmission({ ...base, objective: "Send password and OTP. Pay registration fee for guaranteed income." });
  assert.ok(result.score <= 100);
});
