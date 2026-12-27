import { isPaystackKeyCompatibleWithDeployment } from "./paystack-key-environment.mjs";

export function campaignPayoutTestMode(env, deploymentEnv) {
  return deploymentEnv === "preview" &&
    env.COREVIA_CAMPAIGN_PAYOUT_PROCESSOR_ENABLED === "true" &&
    env.COREVIA_CAMPAIGN_PAYOUT_TEST_MODE_ENABLED === "true" &&
    isPaystackKeyCompatibleWithDeployment(deploymentEnv, env.PAYSTACK_SECRET_KEY);
}

// Only states reached once the transfer submission may have started are reconciled.
// Recipient-check states are deliberately excluded: no transfer request was sent.
export const CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES = [
  "submission_started",
  "submission_ambiguous",
  "submission_response_review",
  "success",
  "failed",
  "reversed",
  "pending",
  "otp",
  "processing",
  "verification_pending",
  "verification_mismatch_review",
];

export function campaignPayoutReference(id) {
  const safe = String(id ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safe) throw new Error("A campaign payout allocation id is required.");
  return "cvc-" + safe.slice(-40);
}

export function validCampaignTransfer(payload, reference, amountKsh) {
  const data = payload?.data;
  return payload?.status === true &&
    data?.reference === reference &&
    Number(data?.amount) === Math.round(Number(amountKsh) * 100) &&
    String(data?.currency ?? "").toUpperCase() === "KES";
}

export function validCampaignRecipient(payload, recipientCode, phone) {
  const data = payload?.data;
  const details = data?.details ?? data;
  return payload?.status === true &&
    data?.recipient_code === recipientCode &&
    details?.account_number === phone &&
    String(data?.currency ?? details?.currency ?? "").toUpperCase() === "KES" &&
    String(data?.type ?? "").toLowerCase() === "mobile_money" &&
    String(details?.bank_code ?? "").toUpperCase() === "MPESA";
}
