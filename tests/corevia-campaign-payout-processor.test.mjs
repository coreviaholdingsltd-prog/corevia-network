import test from "node:test";
import assert from "node:assert/strict";
import {
  campaignPayoutTestMode,
  campaignPayoutReference,
  validCampaignTransfer,
  validCampaignRecipient,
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
