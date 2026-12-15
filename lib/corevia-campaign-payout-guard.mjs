function hasValidTimestamp(value) {
  if (value instanceof Date) return Number.isFinite(value.getTime());
  if (typeof value !== "string" && typeof value !== "number") return false;
  if (typeof value === "string" && value.trim() === "") return false;
  return Number.isFinite(Date.parse(value));
}

/**
 * Campaign payout eligibility is a policy gate only; this module never sends money.
 * Live transfer execution must remain in a separately reviewed processor.
 */
export function evaluateCampaignPayout(input) {
  const blockers = [];
  const amount = Number(input?.allocation?.amountKsh);
  const remaining = Number(input?.remainingContributorBudgetKsh);
  const fundedBudget = Number(input?.payment?.contributorBudgetKsh);
  const serviceFee = Number(input?.payment?.serviceFeeKsh);
  const totalAmount = Number(input?.payment?.totalAmountKsh);
  const proposalId = input?.proposal?.id;
  const contributorId = input?.delivery?.contributorId;
  const deliveryReviewer = input?.delivery?.reviewedBy;
  const recipientVerifier = input?.allocation?.recipientVerifiedBy;
  const releaseApprover = input?.allocation?.releaseApprovedBy;

  if (input?.payoutsEnabled !== true) blockers.push("PAYOUTS_DISABLED");
  if (input?.proposal?.status !== "APPROVED") blockers.push("CAMPAIGN_NOT_APPROVED");
  if (input?.proposal?.riskStatus !== "CLEAR") blockers.push("CAMPAIGN_RISK_NOT_CLEAR");

  if (
    input?.payment?.status !== "PAID" ||
    !hasValidTimestamp(input?.payment?.verifiedAt) ||
    input?.payment?.currency !== "KES" ||
    !proposalId ||
    input?.payment?.proposalId !== proposalId ||
    !Number.isFinite(fundedBudget) ||
    fundedBudget <= 0 ||
    !Number.isFinite(serviceFee) ||
    serviceFee < 0 ||
    !Number.isFinite(totalAmount) ||
    Math.abs(totalAmount - (fundedBudget + serviceFee)) > 0.01
  ) blockers.push("CAMPAIGN_FUNDS_NOT_VERIFIED");

  if (
    input?.delivery?.status !== "ACCEPTED" ||
    !hasValidTimestamp(input?.delivery?.reviewedAt) ||
    !deliveryReviewer
  ) blockers.push("DELIVERY_NOT_ACCEPTED");

  if (
    !proposalId ||
    input?.delivery?.proposalId !== proposalId ||
    input?.allocation?.proposalId !== proposalId ||
    !contributorId ||
    input?.allocation?.contributorId !== contributorId ||
    !input?.delivery?.id ||
    input?.allocation?.deliverySubmissionId !== input.delivery.id
  ) blockers.push("PAYOUT_RECORD_LINK_MISMATCH");

  if (input?.allocation?.currency !== "KES") blockers.push("PAYOUT_CURRENCY_NOT_SUPPORTED");
  if (input?.allocation?.status !== "HELD" || input?.allocation?.payoutReference || input?.allocation?.providerTransferCode) {
    blockers.push("PAYOUT_NOT_IN_HELD_STATE");
  }

  if (!Number.isFinite(amount) || amount <= 0) blockers.push("INVALID_ALLOCATION_AMOUNT");
  if (
    !Number.isFinite(fundedBudget) ||
    fundedBudget <= 0 ||
    !Number.isFinite(remaining) ||
    remaining < 0 ||
    remaining > fundedBudget ||
    amount > remaining
  ) blockers.push("CONTRIBUTOR_BUDGET_EXCEEDED");

  if (!hasValidTimestamp(input?.allocation?.recipientVerifiedAt) || !recipientVerifier) blockers.push("RECIPIENT_NOT_VERIFIED");
  if (!hasValidTimestamp(input?.allocation?.releaseApprovedAt) || !releaseApprover) blockers.push("RELEASE_NOT_APPROVED");
  if (
    deliveryReviewer &&
    recipientVerifier &&
    releaseApprover &&
    new Set([deliveryReviewer, recipientVerifier, releaseApprover]).size !== 3
  ) blockers.push("SEPARATION_OF_DUTIES_FAILED");

  return {
    eligible: blockers.length === 0,
    status: blockers.length === 0 ? "READY_FOR_SEPARATE_PROCESSOR" : "HELD",
    blockers,
    transferInitiated: false,
  };
}
