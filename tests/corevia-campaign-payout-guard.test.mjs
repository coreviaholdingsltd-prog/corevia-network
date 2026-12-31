import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCampaignPayout } from "../lib/corevia-campaign-payout-guard.mjs";

const valid = {
  payoutsEnabled: true,
  proposal: { id: "proposal-1", status: "APPROVED", riskStatus: "CLEAR" },
  payment: {
    proposalId: "proposal-1", status: "PAID", currency: "KES",
    contributorBudgetKsh: 5000, serviceFeeKsh: 750, totalAmountKsh: 5750,
    verifiedAt: "2026-12-04T00:00:00Z",
  },
  delivery: {
    id: "delivery-1", proposalId: "proposal-1", contributorId: "member-1",
    status: "ACCEPTED", reviewedAt: "2026-12-04T00:00:00Z", reviewedBy: "reviewer@example.test",
  },
  allocation: {
    proposalId: "proposal-1", contributorId: "member-1", deliverySubmissionId: "delivery-1",
    amountKsh: 500, currency: "KES", status: "HELD",
    recipientVerifiedAt: "2026-12-04T00:00:00Z", recipientVerifiedBy: "verifier@example.test",
    releaseApprovedAt: "2026-12-04T00:00:00Z", releaseApprovedBy: "approver@example.test",
  },
  remainingContributorBudgetKsh: 500,
};

test("holds every payout by default when payout processing is disabled", () => {
  const result = evaluateCampaignPayout({ ...valid, payoutsEnabled: false });
  assert.equal(result.eligible, false);
  assert.equal(result.status, "HELD");
  assert.ok(result.blockers.includes("PAYOUTS_DISABLED"));
  assert.equal(result.transferInitiated, false);
});

test("requires verified KES campaign funding, matching proposal and reconciled totals", () => {
  const unverified = evaluateCampaignPayout({ ...valid, payment: { ...valid.payment, verifiedAt: null } });
  const wrongCurrency = evaluateCampaignPayout({ ...valid, payment: { ...valid.payment, currency: "USD" } });
  const wrongProposal = evaluateCampaignPayout({ ...valid, payment: { ...valid.payment, proposalId: "another-proposal" } });
  const wrongTotal = evaluateCampaignPayout({ ...valid, payment: { ...valid.payment, totalAmountKsh: 5000 } });
  assert.ok(unverified.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
  assert.ok(wrongCurrency.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
  assert.ok(wrongProposal.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
  assert.ok(wrongTotal.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
});

test("requires risk clearance and accepted, reviewed delivery", () => {
  const risk = evaluateCampaignPayout({ ...valid, proposal: { ...valid.proposal, riskStatus: "REVIEW" } });
  const delivery = evaluateCampaignPayout({ ...valid, delivery: { ...valid.delivery, status: "SUBMITTED" } });
  assert.ok(risk.blockers.includes("CAMPAIGN_RISK_NOT_CLEAR"));
  assert.ok(delivery.blockers.includes("DELIVERY_NOT_ACCEPTED"));
});

test("prevents allocation above the verified contributor budget", () => {
  const overAllocation = evaluateCampaignPayout({ ...valid, allocation: { ...valid.allocation, amountKsh: 501 } });
  const remainingExceedsFunded = evaluateCampaignPayout({ ...valid, remainingContributorBudgetKsh: 5001 });
  assert.ok(overAllocation.blockers.includes("CONTRIBUTOR_BUDGET_EXCEEDED"));
  assert.ok(remainingExceedsFunded.blockers.includes("CONTRIBUTOR_BUDGET_EXCEEDED"));
});

test("requires proposal, contributor and delivery identifiers to agree", () => {
  const wrongContributor = evaluateCampaignPayout({ ...valid, allocation: { ...valid.allocation, contributorId: "another-member" } });
  const wrongDelivery = evaluateCampaignPayout({ ...valid, allocation: { ...valid.allocation, deliverySubmissionId: "another-delivery" } });
  const wrongProposal = evaluateCampaignPayout({ ...valid, delivery: { ...valid.delivery, proposalId: "another-proposal" } });
  assert.ok(wrongContributor.blockers.includes("PAYOUT_RECORD_LINK_MISMATCH"));
  assert.ok(wrongDelivery.blockers.includes("PAYOUT_RECORD_LINK_MISMATCH"));
  assert.ok(wrongProposal.blockers.includes("PAYOUT_RECORD_LINK_MISMATCH"));
});

test("requires recipient verification and a separate release approval", () => {
  const result = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, recipientVerifiedAt: null, recipientVerifiedBy: null, releaseApprovedAt: null, releaseApprovedBy: null },
  });
  assert.ok(result.blockers.includes("RECIPIENT_NOT_VERIFIED"));
  assert.ok(result.blockers.includes("RELEASE_NOT_APPROVED"));
});

test("requires three distinct people for delivery review, recipient verification and release", () => {
  const sameAsReviewer = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, recipientVerifiedBy: "reviewer@example.test" },
  });
  const sameVerifierAndApprover = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, releaseApprovedBy: "verifier@example.test" },
  });
  assert.ok(sameAsReviewer.blockers.includes("SEPARATION_OF_DUTIES_FAILED"));
  assert.ok(sameVerifierAndApprover.blockers.includes("SEPARATION_OF_DUTIES_FAILED"));
});

test("blocks a contributor from reviewing their own delivery", () => {
  const result = evaluateCampaignPayout({
    ...valid,
    delivery: { ...valid.delivery, reviewedBy: "member-1" },
  });
  assert.equal(result.eligible, false);
  assert.equal(result.status, "HELD");
  assert.ok(result.blockers.includes("DELIVERY_REVIEW_NOT_INDEPENDENT"));
  assert.equal(result.transferInitiated, false);
});

test("blocks contributor self-review when actor identifiers contain case or whitespace differences", () => {
  const result = evaluateCampaignPayout({
    ...valid,
    delivery: { ...valid.delivery, reviewedBy: "  MEMBER-1  " },
  });
  assert.equal(result.eligible, false);
  assert.ok(result.blockers.includes("DELIVERY_REVIEW_NOT_INDEPENDENT"));
  assert.equal(result.transferInitiated, false);
});

test("normalizes reviewer identities before enforcing three-person separation", () => {
  const result = evaluateCampaignPayout({
    ...valid,
    delivery: { ...valid.delivery, reviewedBy: "Reviewer@Example.Test" },
    allocation: {
      ...valid.allocation,
      recipientVerifiedBy: " reviewer@example.test ",
    },
  });
  assert.equal(result.eligible, false);
  assert.ok(result.blockers.includes("SEPARATION_OF_DUTIES_FAILED"));
  assert.equal(result.transferInitiated, false);
});

test("blocks wrong payout currency and allocations that are no longer held", () => {
  const wrongCurrency = evaluateCampaignPayout({ ...valid, allocation: { ...valid.allocation, currency: "USD" } });
  const alreadyProcessed = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, status: "PAID", payoutReference: "cvp-already-paid" },
  });
  assert.ok(wrongCurrency.blockers.includes("PAYOUT_CURRENCY_NOT_SUPPORTED"));
  assert.ok(alreadyProcessed.blockers.includes("PAYOUT_NOT_IN_HELD_STATE"));
});

test("eligible result is only a handoff state and never initiates a transfer", () => {
  const result = evaluateCampaignPayout(valid);
  assert.equal(result.eligible, true);
  assert.equal(result.status, "READY_FOR_SEPARATE_PROCESSOR");
  assert.equal(result.transferInitiated, false);
});

test("rejects malformed or empty funding and review timestamps", () => {
  const invalidFundingDate = evaluateCampaignPayout({
    ...valid,
    payment: { ...valid.payment, verifiedAt: "not-a-date" },
  });
  const invalidReviewDate = evaluateCampaignPayout({
    ...valid,
    delivery: { ...valid.delivery, reviewedAt: " " },
  });
  const invalidRecipientDate = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, recipientVerifiedAt: "yesterday-ish" },
  });
  const invalidReleaseDate = evaluateCampaignPayout({
    ...valid,
    allocation: { ...valid.allocation, releaseApprovedAt: null },
  });

  assert.ok(invalidFundingDate.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
  assert.ok(invalidReviewDate.blockers.includes("DELIVERY_NOT_ACCEPTED"));
  assert.ok(invalidRecipientDate.blockers.includes("RECIPIENT_NOT_VERIFIED"));
  assert.ok(invalidReleaseDate.blockers.includes("RELEASE_NOT_APPROVED"));
  for (const result of [invalidFundingDate, invalidReviewDate, invalidRecipientDate, invalidReleaseDate]) {
    assert.equal(result.eligible, false);
    assert.equal(result.transferInitiated, false);
  }
});

test("rejects impossible calendar dates and out-of-range clock or timezone fields", () => {
  const invalidValues = [
    "2026-02-31T00:00:00Z",
    "2026-13-01T00:00:00Z",
    "2026-12-17T25:00:00Z",
    "2026-12-17T10:60:00Z",
    "2026-12-17T10:00:60Z",
    "2026-12-17T10:00:00+01:99",
  ];
  for (const timestamp of invalidValues) {
    const result = evaluateCampaignPayout({
      ...valid,
      payment: { ...valid.payment, verifiedAt: timestamp },
    });
    assert.equal(result.eligible, false, timestamp);
    assert.ok(result.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"), timestamp);
    assert.equal(result.transferInitiated, false, timestamp);
  }
});

test("accepts valid leap-day and timezone-offset evidence timestamps", () => {
  for (const timestamp of ["2024-02-29T23:59:59Z", "2026-12-22T08:15:00+03:00"]) {
    const result = evaluateCampaignPayout({
      ...valid,
      payment: { ...valid.payment, verifiedAt: timestamp },
    });
    assert.equal(result.eligible, true, timestamp);
    assert.equal(result.transferInitiated, false, timestamp);
  }
});

test("rejects a leap day in a non-leap year", () => {
  const result = evaluateCampaignPayout({
    ...valid,
    payment: { ...valid.payment, verifiedAt: "2025-02-29T12:00:00Z" },
  });
  assert.equal(result.eligible, false);
  assert.ok(result.blockers.includes("CAMPAIGN_FUNDS_NOT_VERIFIED"));
  assert.equal(result.transferInitiated, false);
});
