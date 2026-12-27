import test from "node:test";
import assert from "node:assert/strict";
import {
  campaignPayoutTestMode,
  campaignPayoutReference,
  validCampaignTransfer,
  validCampaignRecipient,
  CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES,
} from "../lib/corevia-campaign-payout-processor.mjs";

const preview = {
  COREVIA_CAMPAIGN_PAYOUT_PROCESSOR_ENABLED: "true",
  COREVIA_CAMPAIGN_PAYOUT_TEST_MODE_ENABLED: "true",
  PAYSTACK_SECRET_KEY: "sk_test_example",
};

test("campaign payout test mode is strictly Preview and test-key only", () => {
  assert.equal(campaignPayoutTestMode(preview, "preview"), true);
  assert.equal(campaignPayoutTestMode(preview, "production"), false);
  assert.equal(campaignPayoutTestMode({ ...preview, PAYSTACK_SECRET_KEY: "sk_live_example" }, "preview"), false);
  assert.equal(campaignPayoutTestMode({ ...preview, COREVIA_CAMPAIGN_PAYOUT_TEST_MODE_ENABLED: "false" }, "preview"), false);
  assert.equal(campaignPayoutTestMode({ ...preview, COREVIA_CAMPAIGN_PAYOUT_PROCESSOR_ENABLED: "false" }, "preview"), false);
});

test("campaign payout references are deterministic and bounded", () => {
  assert.equal(campaignPayoutReference("allocation-123"), "cvc-allocation-123");
  assert.throws(() => campaignPayoutReference(""), /allocation id is required/);
  assert.equal(campaignPayoutReference("x".repeat(80)).length, 44);
});

test("provider response must match reference, amount and KES currency", () => {
  const valid = { status: true, data: { reference: "cvc-a1", amount: 12500, currency: "KES" } };
  assert.equal(validCampaignTransfer(valid, "cvc-a1", 125), true);
  assert.equal(validCampaignTransfer({ ...valid, data: { ...valid.data, amount: 12499 } }, "cvc-a1", 125), false);
  assert.equal(validCampaignTransfer({ ...valid, data: { ...valid.data, currency: "USD" } }, "cvc-a1", 125), false);
  assert.equal(validCampaignTransfer({ ...valid, data: { ...valid.data, reference: "other" } }, "cvc-a1", 125), false);
});

test("recipient verification binds the Paystack recipient to the verified Kenyan M-PESA number", () => {
  const payload = { status: true, data: {
    recipient_code: "RCP_test", account_number: "254712345678",
    currency: "KES", type: "mobile_money", bank_code: "MPESA",
  } };
  assert.equal(validCampaignRecipient(payload, "RCP_test", "254712345678"), true);
  const createResponse = { status: true, data: {
    recipient_code: "RCP_create", currency: "KES", type: "mobile_money",
    details: { account_number: "254712345678", bank_code: "MPESA" },
  } };
  assert.equal(validCampaignRecipient(createResponse, "RCP_create", "254712345678"), true);
  assert.equal(validCampaignRecipient(createResponse, "RCP_create", "254700000000"), false);
  assert.equal(validCampaignRecipient(payload, "RCP_other", "254712345678"), false);
  assert.equal(validCampaignRecipient(payload, "RCP_test", "254700000000"), false);
  assert.equal(validCampaignRecipient({ ...payload, data: { ...payload.data, bank_code: "OTHER" } }, "RCP_test", "254712345678"), false);
});

test("recipient checks are not treated as submitted transfers during reconciliation", () => {
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("submission_started"), true);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("submission_ambiguous"), true);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("pending"), true);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("success"), true);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("recipient_check_pending"), false);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("recipient_verification_pending"), false);
  assert.equal(CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES.includes("recipient_mismatch_review"), false);
});


// Synthetic end-to-end policy fixtures: no real member, phone, recipient or provider account is used.
const syntheticPayout = {
  payoutsEnabled: true,
  proposal: { id: "SYNTH-PROP-001", status: "APPROVED", riskStatus: "CLEAR" },
  payment: { proposalId: "SYNTH-PROP-001", status: "PAID", currency: "KES", contributorBudgetKsh: 800, serviceFeeKsh: 200, totalAmountKsh: 1000, verifiedAt: "2026-12-01T10:00:00Z" },
  delivery: { id: "SYNTH-DELIVERY-001", proposalId: "SYNTH-PROP-001", contributorId: "SYNTH-MEMBER-001", status: "ACCEPTED", reviewedAt: "2026-12-02T10:00:00Z", reviewedBy: "reviewer@test.invalid" },
  allocation: { proposalId: "SYNTH-PROP-001", contributorId: "SYNTH-MEMBER-001", deliverySubmissionId: "SYNTH-DELIVERY-001", amountKsh: 500, currency: "KES", status: "HELD", recipientVerifiedAt: "2026-12-03T10:00:00Z", recipientVerifiedBy: "verifier@test.invalid", releaseApprovedAt: "2026-12-04T10:00:00Z", releaseApprovedBy: "approver@test.invalid" },
  remainingContributorBudgetKsh: 800,
};

test("synthetic campaign payout happy path passes policy without initiating a transfer", async () => {
  const { evaluateCampaignPayout } = await import("../lib/corevia-campaign-payout-guard.mjs");
  const result = evaluateCampaignPayout(syntheticPayout);
  assert.equal(result.eligible, true);
  assert.equal(result.status, "READY_FOR_SEPARATE_PROCESSOR");
  assert.equal(result.transferInitiated, false);
});

test("synthetic campaign payout rejects non-distinct staff identities", async () => {
  const { evaluateCampaignPayout } = await import("../lib/corevia-campaign-payout-guard.mjs");
  const result = evaluateCampaignPayout({ ...syntheticPayout, allocation: { ...syntheticPayout.allocation, releaseApprovedBy: "reviewer@test.invalid" } });
  assert.ok(result.blockers.includes("SEPARATION_OF_DUTIES_FAILED"));
  assert.equal(result.transferInitiated, false);
});

test("synthetic campaign payout rejects allocation above remaining contributor pool", async () => {
  const { evaluateCampaignPayout } = await import("../lib/corevia-campaign-payout-guard.mjs");
  const result = evaluateCampaignPayout({ ...syntheticPayout, allocation: { ...syntheticPayout.allocation, amountKsh: 801 } });
  assert.ok(result.blockers.includes("CONTRIBUTOR_BUDGET_EXCEEDED"));
  assert.equal(result.transferInitiated, false);
});

test("synthetic Paystack recipient fixture rejects a mismatched phone, currency or recipient code", () => {
  const recipient = { status: true, data: { recipient_code: "RCP_SYNTHETIC", account_number: "254700000000", currency: "KES", type: "mobile_money", bank_code: "MPESA" } };
  assert.equal(validCampaignRecipient(recipient, "RCP_SYNTHETIC", "254700000000"), true);
  assert.equal(validCampaignRecipient(recipient, "RCP_SYNTHETIC", "254711111111"), false);
  assert.equal(validCampaignRecipient(recipient, "RCP_OTHER", "254700000000"), false);
  assert.equal(validCampaignRecipient({ ...recipient, data: { ...recipient.data, currency: "USD" } }, "RCP_SYNTHETIC", "254700000000"), false);
});

test("synthetic Paystack transfer fixture rejects wrong reference, amount and currency", () => {
  const transfer = { status: true, data: { reference: "cvc-SYNTHETIC-001", amount: 50000, currency: "KES", status: "success" } };
  assert.equal(validCampaignTransfer(transfer, "cvc-SYNTHETIC-001", 500), true);
  assert.equal(validCampaignTransfer(transfer, "cvc-OTHER", 500), false);
  assert.equal(validCampaignTransfer(transfer, "cvc-SYNTHETIC-001", 501), false);
  assert.equal(validCampaignTransfer({ ...transfer, data: { ...transfer.data, currency: "USD" } }, "cvc-SYNTHETIC-001", 500), false);
});

test("synthetic campaign test configuration rejects Production and live credentials", () => {
  const env = { ...preview, PAYSTACK_SECRET_KEY: "sk_test_SYNTHETIC_NOT_A_REAL_KEY" };
  assert.equal(campaignPayoutTestMode(env, "preview"), true);
  assert.equal(campaignPayoutTestMode(env, "production"), false);
  assert.equal(campaignPayoutTestMode({ ...env, PAYSTACK_SECRET_KEY: "sk_live_SYNTHETIC" }, "preview"), false);
});
