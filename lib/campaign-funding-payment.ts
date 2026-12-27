import { prisma } from "@/lib/prisma";

type CampaignFundingProviderPayment = {
  reference: string;
  amount: number;
  currency: string;
  status: string;
  paid_at?: string | null;
  metadata?: Record<string, unknown> | null;
};

function validateFundingPayment(
  payment: CampaignFundingProviderPayment,
  stored: {
    id: string;
    proposalId: string;
    provider: string;
    providerReference: string;
    currency: string;
    totalAmountKsh: unknown;
    contributorBudgetKsh: unknown;
    serviceFeeKsh: unknown;
    status: string;
    proposal: { ownerUserId: string | null };
  },
  expectedUserId?: string,
) {
  const metadata = payment.metadata ?? {};
  const expectedKobo = Math.round(Number(stored.totalAmountKsh) * 100);
  const budget = Number(stored.contributorBudgetKsh);
  const fee = Number(stored.serviceFeeKsh);
  const total = Number(stored.totalAmountKsh);

  if (stored.provider !== "PAYSTACK") throw new Error("Unsupported campaign funding provider.");
  if (!stored.proposal.ownerUserId) throw new Error("Campaign proposal is not linked to an account owner.");
  if (expectedUserId && stored.proposal.ownerUserId !== expectedUserId) {
    throw new Error("This campaign funding payment belongs to another account.");
  }
  if (payment.reference !== stored.providerReference) throw new Error("Paystack reference did not match the saved campaign payment.");
  if (payment.status !== "success") throw new Error("Campaign payment has not been completed.");
  if (String(payment.currency).toUpperCase() !== "KES" || stored.currency !== "KES") {
    throw new Error("Campaign funding currency must be KES.");
  }
  if (!Number.isSafeInteger(Number(payment.amount)) || Number(payment.amount) !== expectedKobo) {
    throw new Error("Campaign funding amount did not match the approved amount.");
  }
  if (!Number.isFinite(budget) || budget <= 0 || !Number.isFinite(fee) || fee < 0 ||
      !Number.isFinite(total) || Math.abs(total - budget - fee) > 0.01) {
    throw new Error("Saved campaign funding allocation is invalid.");
  }
  if (metadata.purpose !== "COREVIA_BUSINESS_CAMPAIGN_FUNDING" ||
      metadata.paymentId !== stored.id ||
      metadata.proposalId !== stored.proposalId ||
      metadata.userId !== stored.proposal.ownerUserId) {
    throw new Error("Campaign funding metadata did not match the saved payment.");
  }
}

export async function processCampaignFundingPayment(
  payment: CampaignFundingProviderPayment,
  expectedUserId?: string,
) {
  const reference = String(payment.reference ?? "").trim();
  if (!reference) throw new Error("Campaign funding reference is missing.");

  const stored = await prisma.campaignFundingPayment.findUnique({
    where: { providerReference: reference },
    include: { proposal: { select: { ownerUserId: true } } },
  });
  if (!stored) throw new Error("Campaign funding reference was not found.");
  validateFundingPayment({ ...payment, reference }, stored, expectedUserId);

  const paidAt = payment.paid_at && !Number.isNaN(Date.parse(payment.paid_at))
    ? new Date(payment.paid_at)
    : new Date();

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "CampaignFundingPayment"
      WHERE "providerReference" = ${reference}
      FOR UPDATE
    `;
    if (locked.length !== 1) throw new Error("Campaign funding payment could not be locked.");

    const current = await tx.campaignFundingPayment.findUnique({
      where: { providerReference: reference },
      include: { proposal: { select: { ownerUserId: true } } },
    });
    if (!current) throw new Error("Campaign funding payment record disappeared.");
    validateFundingPayment({ ...payment, reference }, current, expectedUserId);

    if (current.status !== "PAID") {
      if (current.status !== "PENDING") throw new Error("Campaign funding payment is not in a payable state.");
      const updated = await tx.campaignFundingPayment.updateMany({
        where: { id: current.id, status: "PENDING" },
        data: { status: "PAID", paidAt, verifiedAt: new Date(), failureReason: null },
      });
      if (updated.count !== 1) throw new Error("Campaign funding payment changed during verification.");
    }

    // Classify the cleared receipt idempotently. Only the company fee enters
    // the company Till queue; the contributor pool remains protected and is
    // never treated as company revenue or remitted to the company Till.
    const companyFeeEntry = await tx.ledgerEntry.upsert({
      where: { reference: `CV-CAM-FEE-${current.id}` },
      create: {
        ownerType: "COREVIA",
        amount: current.serviceFeeKsh,
        type: "BUSINESS_CAMPAIGN_REVENUE",
        reference: `CV-CAM-FEE-${current.id}`,
        description: `Corevia campaign company fee for ${current.providerReference}`,
      },
      update: {},
    });

    await tx.ledgerEntry.upsert({
      where: { reference: `CV-CAM-POOL-${current.id}` },
      create: {
        ownerType: "COREVIA",
        amount: current.contributorBudgetKsh,
        type: "BUSINESS_CAMPAIGN_CONTRIBUTOR_POOL",
        reference: `CV-CAM-POOL-${current.id}`,
        description: `Reserved contributor pool for ${current.providerReference}`,
      },
      update: {},
    });

    await tx.coreviaTillSettlement.upsert({
      where: { ledgerEntryId: companyFeeEntry.id },
      create: {
        ledgerEntryId: companyFeeEntry.id,
        amount: Number(current.serviceFeeKsh),
        reference: `cvt-campaign-fee-${current.id}`,
      },
      update: {},
    });

    return {
      alreadyProcessed: current.status === "PAID",
      proposalId: current.proposalId,
      paymentId: current.id,
      status: "PAID",
      message: "Campaign funding is verified. Contributor matching remains subject to the existing campaign approval and automation gates.",
    };
  }, { maxWait: 10000, timeout: 15000 });
}
