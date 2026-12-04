/**
 * Campaign payout eligibility is a policy gate only; this module never sends money.
 * Live transfer execution must remain in a separately reviewed processor.
 */
export function evaluateCampaignPayout(input) {
  const blockers = [];
  const amount = Number(input?.allocation?.amountKsh);
  const remaining = Number(input?.remainingContributorBudgetKsh);
  const fundedBudget = Number(input?.payment?.contributorBudgetKsh);
  const proposalId = input?.proposal?.id;
  const contributorId = input?.delivery?.contributorId;

  if (input?.payoutsEnabled !== true) blockers.push("PAYOUTS_DISABLED");
  if (input?.proposal?.status !== "APPROVED") blockers.push("CAMPAIGN_NOT_APPROVED");
  if (input?.proposal?.riskStatus !== "CLEAR") blockers.push("CAMPAIGN_RISK_NOT_CLEAR");

  if (
    input?.payment?.status !== "PAID" ||
    !input?.payment?.verifiedAt ||
    input?.payment?.currency !== "KES" ||
    !proposalId ||
    input?.payment?.proposalId !== proposalId
  ) blockers.push("CAMPAIGN_FUNDS_NOT_VERIFIED");

  if (
    input?.delivery?.status !== "ACCEPTED" ||
    !input?.delivery?.reviewedAt ||
    !input?.delivery?.reviewedBy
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

  if (!Number.isFinite(amount) || amount <= 0) blockers.push("INVALID_ALLOCATION_AMOUNT");
  if (
    !Number.isFinite(fundedBudget) ||
    fundedBudget <= 0 ||
    !Number.isFinite(remaining) ||
    remaining < 0 ||
    remaining > fundedBudget ||
    amount > remaining
  ) blockers.push("CONTRIBUTOR_BUDGET_EXCEEDED");

  if (!input?.allocation?.recipientVerifiedAt || !input?.allocation?.recipientVerifiedBy) blockers.push("RECIPIENT_NOT_VERIFIED");
  if (!input?.allocation?.releaseApprovedAt || !input?.allocation?.releaseApprovedBy) blockers.push("RELEASE_NOT_APPROVED");

  return {
    eligible: blockers.length === 0,
    status: blockers.length === 0 ? "READY_FOR_SEPARATE_PROCESSOR" : "HELD",
    blockers,
    transferInitiated: false,
  };
}
