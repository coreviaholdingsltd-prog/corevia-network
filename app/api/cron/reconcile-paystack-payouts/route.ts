import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import { applyPaystackTransferOutcome } from "@/lib/paystack-transfer-settlement";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";
import { buildPaystackPayoutReference } from "@/lib/paystack-payout-reference.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaystackVerifyPayload = {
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

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: "Paystack is not configured." }, { status: 503 });
  }
  if (!isPaystackKeyCompatibleWithDeployment(process.env.VERCEL_ENV, secretKey)) {
    console.error("Paystack reconciliation blocked: secret-key mode does not match this deployment environment.");
    return NextResponse.json({ error: "Paystack key mode does not match this deployment environment." }, { status: 503 });
  }

  const now = new Date();
  const staleBefore = new Date(now.getTime() - 2 * 60 * 1000);
  const reverifyBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const candidateSelect = {
    id: true, userId: true, amount: true, fee: true, netAmount: true,
    status: true, reference: true, payoutReference: true,
  } satisfies Prisma.WithdrawalSelect;
  type ReconciliationWithdrawal = Prisma.WithdrawalGetPayload<{
    select: typeof candidateSelect;
  }>;
  let processing: ReconciliationWithdrawal[];
  let paidForReverification: ReconciliationWithdrawal[];
  let pendingRecovery: ReconciliationWithdrawal[];
  try {
    [processing, pendingRecovery, paidForReverification] = await Promise.all([
      prisma.withdrawal.findMany({
        where: {
          status: "PROCESSING",
          payoutReference: { not: null },
          createdAt: { lte: staleBefore },
        },
        orderBy: { createdAt: "asc" },
        take: 25,
        select: candidateSelect,
      }),
      prisma.withdrawal.findMany({
        where: {
          status: "PENDING",
          payoutReference: null,
          processorStatus: "queued",
          createdAt: { lte: staleBefore },
        },
        orderBy: { createdAt: "asc" },
        take: 25,
        select: candidateSelect,
      }),
      prisma.withdrawal.findMany({
        where: {
          status: "PAID",
          processorStatus: "success",
          payoutReference: { not: null },
          OR: [{ lastVerifiedAt: null }, { lastVerifiedAt: { lte: reverifyBefore } }],
        },
        orderBy: [{ lastVerifiedAt: "asc" }, { settledAt: "asc" }],
        take: 25,
        select: {
          id: true, userId: true, amount: true, fee: true, netAmount: true,
          status: true, reference: true, payoutReference: true,
        },
      }),
    ]);
  } catch (error) {
    const diagnostic = error as { name?: string; code?: string };
    console.error("Paystack reconciliation database lookup failed:", {
      name: diagnostic?.name ?? "UnknownError",
      code: diagnostic?.code ?? "unknown",
    });
    return NextResponse.json(
      { error: "Reconciliation data lookup failed.", code: diagnostic?.code ?? null },
      { status: 503 },
    );
  }

  const candidates = [...processing, ...pendingRecovery, ...paidForReverification];
  const outcomes: Array<{ reference: string; outcome: string }> = [];

  for (const withdrawal of candidates) {
    const isPendingRecovery = withdrawal.status === "PENDING" && !withdrawal.payoutReference;
    const reference = withdrawal.payoutReference ??
      (isPendingRecovery ? buildPaystackPayoutReference(withdrawal.reference) : null);
    if (!reference) continue;

    try {
      const response = await fetch(
        `https://api.paystack.co/transfer/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${secretKey}` },
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!response.ok) {
        outcomes.push({ reference, outcome: "verification_pending" });
        continue;
      }

      const payload = (await response.json()) as PaystackVerifyPayload;
      const transfer = payload.data;
      if (payload.status !== true || !transfer || transfer.reference !== reference) {
        outcomes.push({ reference, outcome: "verification_unconfirmed" });
        continue;
      }

      const expectedAmount = Math.round(Number(withdrawal.netAmount) * 100);
      if (
        String(transfer.currency ?? "").toUpperCase() !== "KES" ||
        Number(transfer.amount) !== expectedAmount
      ) {
        console.error("Paystack reconciliation mismatch:", {
          reference,
          currency: transfer.currency,
          amount: transfer.amount,
        });
        outcomes.push({ reference, outcome: "manual_review_mismatch" });
        continue;
      }

      const providerStatus = String(transfer.status ?? "").toLowerCase();
      if (["pending", "otp", "processing"].includes(providerStatus)) {
        if (isPendingRecovery) {
          const claimed = await prisma.withdrawal.updateMany({
            where: {
              id: withdrawal.id,
              status: "PENDING",
              payoutReference: null,
              processorStatus: "queued",
            },
            data: {
              status: "PROCESSING",
              payoutReference: reference,
              processorStatus: providerStatus,
              initiatedAt: new Date(),
            },
          });
          if (claimed.count !== 1) {
            outcomes.push({ reference, outcome: "pending_recovery_claim_lost" });
            continue;
          }
        }
        if (withdrawal.status === "PAID") {
          await prisma.withdrawal.updateMany({
            where: { id: withdrawal.id, status: "PAID" },
            data: { lastVerifiedAt: new Date() },
          });
          outcomes.push({ reference, outcome: "manual_review_paid_transfer_pending" });
        } else {
          outcomes.push({ reference, outcome: providerStatus });
        }
        continue;
      }

      if (!["success", "failed", "reversed"].includes(providerStatus)) {
        if (withdrawal.status === "PAID") {
          await prisma.withdrawal.updateMany({
            where: { id: withdrawal.id, status: "PAID" },
            data: { lastVerifiedAt: new Date() },
          });
          outcomes.push({ reference, outcome: "manual_review_unrecognized_paid_status" });
        } else {
          outcomes.push({ reference, outcome: "unrecognized_status" });
        }
        continue;
      }

      const result = await prisma.$transaction(async (tx) => {
        if (isPendingRecovery) {
          const claimed = await tx.withdrawal.updateMany({
            where: {
              id: withdrawal.id,
              status: "PENDING",
              payoutReference: null,
              processorStatus: "queued",
            },
            data: {
              status: "PROCESSING",
              payoutReference: reference,
              processorStatus: "verified_transfer_recovery",
              initiatedAt: new Date(),
            },
          });
          if (claimed.count !== 1) {
            return { processed: false, outcome: "pending_recovery_claim_lost" };
          }
        }
        const settlement = await applyPaystackTransferOutcome(
          tx,
          {
            id: withdrawal.id,
            userId: withdrawal.userId,
            amount: Number(withdrawal.amount),
            fee: Number(withdrawal.fee),
            reference: withdrawal.reference,
          },
          providerStatus as "success" | "failed" | "reversed",
          transfer.transfer_code,
        );

        if (withdrawal.status === "PAID" && providerStatus === "failed") {
          await tx.withdrawal.updateMany({
            where: { id: withdrawal.id, status: "PAID" },
            data: { lastVerifiedAt: new Date() },
          });
          return { processed: false, outcome: "manual_review_paid_failed_conflict" };
        }
        if (withdrawal.status === "PAID" && providerStatus === "success") {
          await tx.withdrawal.updateMany({
            where: { id: withdrawal.id, status: "PAID" },
            data: { lastVerifiedAt: new Date() },
          });
          return { ...settlement, outcome: "verified_paid" };
        }
        return settlement;
      });
      outcomes.push({ reference, outcome: result.outcome });
    } catch (error) {
      console.error("Paystack payout reconciliation failed:", reference, error);
      outcomes.push({ reference, outcome: "retry_later" });
    }
  }

  return NextResponse.json({
    checked: candidates.length,
    processingChecked: processing.length,
    pendingRecoveryChecked: pendingRecovery.length,
    paidRechecked: paidForReverification.length,
    outcomes,
  });
}
