import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCampaignPayout } from "../lib/corevia-campaign-payout-guard.mjs";

const valid = {
  payoutsEnabled: true,
  proposal: { status: "APPROVED", riskStatus: "CLEAR" },
  payment: { status: "PAID", verifiedAt: "2026-12-04T00:00:00Z" },
  delivery: { status: "ACCEPTED", reviewedAt: "2026-12-04T00:00:00Z", reviewedBy: "reviewer@example.test" },
  allocation: { amountKsh: 500, recipientVerifiedAt: "2026-12-04T00:00:00Z", recipientVerifiedBy: "reviewer@example.test", releaseApprovedAt: "2026-12-04T00:00:00Z", releaseApprovedBy: "approver@example.test" },
  remainingContributorBudgetKsh: 500,
};

test("holds every payout by default when payout processing is disabled", () => {
  const result = evaluateCampaignPayout({ ...valid, payoutsEnabled: false });
  assert.equal(result.eligible, false);
  assert.equal(result.status, "HELD");
  assert.ok(result.blockers.includes("PAYOUTS_DISABLED"));
  assert.equal(result.transferInitiated, false);
});

test("requires verified campaign funding, not a client-submitted claim", () => {
  const result = evaluateCampaignPayout({ ...valid, payment: { status: "PAID", verifiedAt: null } });
  assert.ok(result.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
});

test("requires risk clearance and accepted, reviewed delivery", () => {
  const risk = evaluateCampaignPayout({ ...valid, proposal: { status: "APPROVED", riskStatus: "REVIEW" } });
  const delivery = evaluateCampaignPayout({ ...valid, delivery: { status: "SUBMITTED" } });
  assert.ok(risk.blockers.includes("CAMPAIGN_RISK_NOT_CLEAR"));
  assert.ok(delivery.blockers.includes("DELIVERY_NOT_ACCEPTED"));
});

test("prevents allocation above remaining contributor budget", () => {
  const result = evaluateCampaignPayout({ ...valid, allocation: { ...valid.allocation, amountKsh: 501 } });
  assert.ok(result.blockers.includes("CONTRIBUTOR_BUDGET_EXCEEDED"));
});

test("requires recipient verification and a separate release approval", () => {
  const result = evaluateCampaignPayout({ ...valid, allocation: { amountKsh: 500 } });
  assert.ok(result.blockers.includes("RECIPIENT_NOT_VERIFIED"));
  assert.ok(result.blockers.includes("RELEASE_NOT_APPROVED"));
});

test("eligible result is only a handoff state and never initiates a transfer", () => {
  const result = evaluateCampaignPayout(valid);
  assert.equal(result.eligible, true);
  assert.equal(result.status, "READY_FOR_SEPARATE_PROCESSOR");
  assert.equal(result.transferInitiated, false);
});
