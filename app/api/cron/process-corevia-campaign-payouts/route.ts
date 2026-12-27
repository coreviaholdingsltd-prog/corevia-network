import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateCampaignPayout } from "@/lib/corevia-campaign-payout-guard.mjs";
import {
  campaignPayoutTestMode,
  campaignPayoutReference,
  validCampaignTransfer,
  validCampaignRecipient,
  CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES,
} from "@/lib/corevia-campaign-payout-processor.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaystackPayload = {
  status?: boolean;
  message?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    transfer_code?: string;
  };
};

const money = (value: unknown) => Math.round(Number(value) * 100) / 100;

/**
 * Preview-only campaign payout worker.
 * A verified recipient and independently recorded release approval are mandatory.
 * The worker never reads or mutates member wallets/withdrawals.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!campaignPayoutTestMode(process.env, process.env.VERCEL_ENV) || !key) {
    return NextResponse.json({
      enabled: false,
      mode: "preview_test_only",
      message: "Campaign payout processing is disabled outside explicitly enabled Preview test mode.",
    });
  }

  try {
    const lock = await prisma.$transaction(async (tx) => {
      const locks = await tx.$queryRaw<Array<{ locked: boolean }>>`
        SELECT pg_try_advisory_xact_lock(724190113) AS locked
      `;
      if (!locks[0]?.locked) return { skipped: "another_campaign_worker_running" as const };

      // A process can stop after claiming an allocation but before recipient
      // verification completes. That state is known not to have submitted a
      // transfer, so safely release stale claims after the bounded provider timeout.
      await tx.campaignPayoutAllocation.updateMany({
        where: {
          status: "PROCESSING",
          processorStatus: "recipient_check_pending",
          initiatedAt: { lt: new Date(Date.now() - 5 * 60 * 1000) },
        },
        data: {
          status: "HELD",
          payoutReference: null,
          initiatedAt: null,
          processorStatus: "recipient_verification_pending",
          lastError: "A recipient check did not complete; no transfer was submitted. Safe to retry recipient verification.",
        },
      });

      // Only states reached once the transfer request may have started are reconciled.
      const unresolved = await tx.campaignPayoutAllocation.findFirst({
        where: {
          status: "PROCESSING",
          payoutReference: { not: null },
          processorStatus: { in: CAMPAIGN_PAYOUT_RECONCILIATION_STATUSES },
        },
        orderBy: { initiatedAt: "asc" },
        select: {
          id: true, payoutReference: true, amountKsh: true, providerTransferCode: true,
        },
      });
      if (unresolved) return { reconcile: unresolved };

      const candidate = await tx.campaignPayoutAllocation.findFirst({
        where: {
          status: "HELD",
          payoutReference: null,
          OR: [
            { processorStatus: null },
            { processorStatus: { in: ["queued", "recipient_verification_pending"] } },
          ],
          recipientVerifiedAt: { not: null },
          recipientVerifiedBy: { not: null },
          recipientVerificationEvidence: { not: null },
          releaseApprovalEvidence: { not: null },
          releaseApprovedAt: { not: null },
          releaseApprovedBy: { not: null },
          beneficiaryPhone: { not: null },
          recipientCode: { not: null },
          currency: "KES",
        },
        orderBy: { createdAt: "asc" },
        include: {
          proposal: { include: { fundingPayments: { where: { status: "PAID" }, orderBy: { verifiedAt: "desc" }, take: 2 } } },
          deliverySubmission: true,
        },
      });
      if (!candidate) return { skipped: "no_verified_campaign_payout_ready" as const };

      const funding = candidate.proposal.fundingPayments;
      if (funding.length !== 1) {
        await tx.campaignPayoutAllocation.updateMany({
          where: { id: candidate.id, status: "HELD", payoutReference: null },
          data: { processorStatus: "funding_payment_ambiguous", lastError: "Exactly one paid campaign funding record is required." },
        });
        return { skipped: "funding_payment_ambiguous" as const };
      }

      const payment = funding[0];
      const committed = await tx.campaignPayoutAllocation.aggregate({
        where: {
          proposalId: candidate.proposalId,
          id: { not: candidate.id },
          status: { notIn: ["FAILED", "CANCELLED"] },
        },
        _sum: { amountKsh: true },
      });
      const fundedBudget = money(payment.contributorBudgetKsh);
      const remainingBudget = money(fundedBudget - Number(committed._sum.amountKsh ?? 0));
      const decision = evaluateCampaignPayout({
        payoutsEnabled: true,
        proposal: { id: candidate.proposal.id, status: candidate.proposal.status, riskStatus: candidate.proposal.riskStatus },
        payment: {
          proposalId: payment.proposalId, status: payment.status, currency: payment.currency,
          contributorBudgetKsh: payment.contributorBudgetKsh,
          serviceFeeKsh: payment.serviceFeeKsh, totalAmountKsh: payment.totalAmountKsh,
          verifiedAt: payment.verifiedAt,
        },
        delivery: {
          id: candidate.deliverySubmission.id,
          proposalId: candidate.deliverySubmission.proposalId,
          contributorId: candidate.deliverySubmission.contributorId,
          status: candidate.deliverySubmission.status,
          reviewedAt: candidate.deliverySubmission.reviewedAt,
          reviewedBy: candidate.deliverySubmission.reviewedBy,
        },
        allocation: candidate,
        remainingContributorBudgetKsh: remainingBudget,
      });
      if (!decision.eligible) {
        await tx.campaignPayoutAllocation.updateMany({
          where: { id: candidate.id, status: "HELD", payoutReference: null },
          data: { processorStatus: "held_policy_check", lastError: decision.blockers.join(",") },
        });
        return { skipped: "campaign_payout_held", blockers: decision.blockers };
      }

      const phone = String(candidate.beneficiaryPhone ?? "");
      if (!/^254[17]\d{8}$/.test(phone) || !String(candidate.recipientCode ?? "").trim()) {
        await tx.campaignPayoutAllocation.updateMany({
          where: { id: candidate.id, status: "HELD", payoutReference: null },
          data: { processorStatus: "held_recipient_data_invalid", lastError: "A verified Kenyan mobile number and Paystack recipient code are required." },
        });
        return { skipped: "recipient_data_invalid" as const };
      }

      const reference = campaignPayoutReference(candidate.id);
      const claimed = await tx.campaignPayoutAllocation.updateMany({
        where: { id: candidate.id, status: "HELD", payoutReference: null },
        data: {
          status: "PROCESSING",
          processorStatus: "recipient_check_pending",
          payoutReference: reference,
          attempts: { increment: 1 },
          initiatedAt: new Date(),
          lastError: null,
        },
      });
      if (claimed.count !== 1) return { skipped: "campaign_claim_lost" as const };
      return {
        submit: {
          id: candidate.id, reference, amountKsh: money(candidate.amountKsh),
          recipientCode: String(candidate.recipientCode),
          phone,
        },
      };
    }, { maxWait: 10000, timeout: 20000 });

    if ("skipped" in lock) return NextResponse.json(lock);
    if ("reconcile" in lock && lock.reconcile) {
      const payout = lock.reconcile;
      const reference = payout.payoutReference!;
      const response = await fetch(
        `https://api.paystack.co/transfer/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${key}` }, cache: "no-store", signal: AbortSignal.timeout(15000) },
      );
      if (!response.ok) return NextResponse.json({ outcome: "verification_pending", reference });
      const payload = await response.json() as PaystackPayload;
      if (!validCampaignTransfer(payload, reference, money(payout.amountKsh))) {
        await prisma.campaignPayoutAllocation.updateMany({
          where: { id: payout.id, status: "PROCESSING", payoutReference: reference },
          data: { processorStatus: "verification_mismatch_review", lastVerifiedAt: new Date(), lastError: "Paystack verification did not match the committed KES amount and reference." },
        });
        return NextResponse.json({ outcome: "verification_mismatch_review", reference });
      }
      const status = String(payload.data?.status ?? "").toLowerCase();
      if (status === "success") {
        await prisma.campaignPayoutAllocation.updateMany({
          where: { id: payout.id, status: "PROCESSING", payoutReference: reference },
          data: {
            status: "PAID", processorStatus: "success",
            providerTransferCode: payload.data?.transfer_code ?? payout.providerTransferCode,
            settledAt: new Date(), paidAt: new Date(), lastVerifiedAt: new Date(), lastError: null,
          },
        });
        return NextResponse.json({ outcome: "campaign_payout_paid", reference });
      }
      if (status === "failed" || status === "reversed") {
        await prisma.campaignPayoutAllocation.updateMany({
          where: { id: payout.id, status: "PROCESSING", payoutReference: reference },
          data: {
            status: "FAILED", processorStatus: status,
            providerTransferCode: payload.data?.transfer_code ?? payout.providerTransferCode,
            settledAt: new Date(), lastVerifiedAt: new Date(),
            lastError: `Paystack reported ${status}; allocation retained for reconciliation.`,
          },
        });
        return NextResponse.json({ outcome: `campaign_payout_${status}`, reference });
      }
      await prisma.campaignPayoutAllocation.updateMany({
        where: { id: payout.id, status: "PROCESSING", payoutReference: reference },
        data: {
          processorStatus: ["pending", "otp", "processing"].includes(status) ? status : "verification_pending",
          providerTransferCode: payload.data?.transfer_code ?? payout.providerTransferCode,
          lastVerifiedAt: new Date(),
        },
      });
      return NextResponse.json({ outcome: "campaign_payout_pending", reference, providerStatus: status || "unknown" });
    }

    if (!("submit" in lock) || !lock.submit) return NextResponse.json({ skipped: "no_campaign_payout_submission" });
    const payout = lock.submit;

    // Confirm Paystack still maps the recipient code to the verified M-PESA destination.
    let recipientResponse: Response;
    let recipientPayload: PaystackPayload | null;
    try {
      recipientResponse = await fetch(
        "https://api.paystack.co/transferrecipient/" + encodeURIComponent(payout.recipientCode),
        { headers: { Authorization: "Bearer " + key }, cache: "no-store", signal: AbortSignal.timeout(12000) },
      );
      recipientPayload = await recipientResponse.json().catch(() => null) as PaystackPayload | null;
    } catch {
      await prisma.campaignPayoutAllocation.updateMany({
        where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
        data: {
          status: "HELD", payoutReference: null, initiatedAt: null,
          processorStatus: "recipient_verification_pending",
          lastError: "Paystack recipient could not be re-verified; no transfer submitted. Safe to retry recipient verification.",
        },
      });
      return NextResponse.json({ outcome: "recipient_verification_pending_no_transfer", reference: payout.reference });
    }
    if (
      !recipientResponse.ok ||
      !validCampaignRecipient(recipientPayload, payout.recipientCode, payout.phone)
    ) {
      await prisma.campaignPayoutAllocation.updateMany({
        where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
        data: {
          status: "HELD", payoutReference: null, initiatedAt: null,
          recipientVerifiedAt: null, recipientVerifiedBy: null,
          recipientVerificationEvidence: null, beneficiaryPhone: null, recipientCode: null,
          releaseApprovedAt: null, releaseApprovedBy: null, releaseApprovalEvidence: null,
          processorStatus: "recipient_mismatch_review",
          lastError: "Paystack recipient did not match the verified M-PESA beneficiary; no transfer submitted. Beneficiary and release checks must be repeated.",
        },
      });
      return NextResponse.json({ outcome: "recipient_mismatch_no_transfer", reference: payout.reference });
    }

    // From this point onward the provider submission may occur. Mark it before
    // the network call so a crash is reconciled by the same reference, never retried.
    const submissionStarted = await prisma.campaignPayoutAllocation.updateMany({
      where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
      data: { processorStatus: "submission_started", lastError: null },
    });
    if (submissionStarted.count !== 1) {
      return NextResponse.json({ outcome: "submission_claim_changed_no_transfer", reference: payout.reference }, { status: 409 });
    }

    let response: Response;
    let payload: PaystackPayload | null;
    try {
      response = await fetch("https://api.paystack.co/transfer", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "balance", amount: Math.round(payout.amountKsh * 100),
          recipient: payout.recipientCode, reference: payout.reference,
          currency: "KES", reason: "Corevia campaign contributor payout (Preview test)",
        }),
        cache: "no-store", signal: AbortSignal.timeout(20000),
      });
      payload = await response.json().catch(() => null) as PaystackPayload | null;
    } catch {
      await prisma.campaignPayoutAllocation.updateMany({
        where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
        data: { processorStatus: "submission_ambiguous", lastError: "Provider response timed out; reconcile by the same reference. Do not resubmit." },
      });
      return NextResponse.json({ outcome: "submission_ambiguous_reconcile_only", reference: payout.reference });
    }

    if (!response.ok || !validCampaignTransfer(payload, payout.reference, payout.amountKsh)) {
      await prisma.campaignPayoutAllocation.updateMany({
        where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
        data: {
          processorStatus: "submission_response_review",
          providerTransferCode: payload?.data?.transfer_code ?? null,
          lastError: "Submission response was not a verified match; reconcile by reference before any retry.",
        },
      });
      return NextResponse.json({ outcome: "submission_response_review", reference: payout.reference });
    }

    await prisma.campaignPayoutAllocation.updateMany({
      where: { id: payout.id, status: "PROCESSING", payoutReference: payout.reference },
      data: {
        processorStatus: String(payload?.data?.status ?? "pending").toLowerCase(),
        providerTransferCode: payload?.data?.transfer_code ?? null,
        lastVerifiedAt: new Date(),
      },
    });
    return NextResponse.json({ outcome: "submitted_for_provider_verification", reference: payout.reference });
  } catch (error) {
    console.error("Corevia campaign payout worker failed:", error);
    return NextResponse.json({ error: "Campaign payout worker failed safely; inspect logs." }, { status: 503 });
  }
}
