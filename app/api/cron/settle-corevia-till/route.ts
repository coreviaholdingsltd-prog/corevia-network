import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildTillBatchReference,
  evaluateCoreviaTillFloat,
  matchesTillTransfer,
  selectTillBatchAmount,
} from "@/lib/corevia-till-settlement";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TransferPayload = {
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
const MINIMUM_REJECTION = "The minimum amount you may send in a single transfer at this time is: 5.00 KES.";

async function verifyTransfer(secretKey: string, reference: string, amount: number) {
  const response = await fetch(
    `https://api.paystack.co/transfer/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store", signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) return null;
  const payload = await response.json() as TransferPayload;
  const transfer = payload.data;
  if (payload.status !== true || !transfer || !matchesTillTransfer(
    { reference, amountKsh: amount, currency: "KES" }, transfer,
  )) return null;
  return String(transfer.status ?? "").toLowerCase();
}

/** Company-only fee remittance. Member payout processing is deliberately untouched. */
async function runTillSettlement(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (process.env.COREVIA_TILL_SETTLEMENT_ENABLED !== "true") {
    return NextResponse.json({ enabled: false, message: "Till settlement worker is disabled." });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const recipientCode = process.env.COREVIA_PAYSTACK_TILL_RECIPIENT_CODE;
  const feeReserve = Number(process.env.COREVIA_TILL_TRANSFER_FEE_RESERVE_KSH);
  if (!secretKey || !recipientCode || !Number.isFinite(feeReserve) || feeReserve <= 0) {
    return NextResponse.json({ error: "Till recipient, Paystack key, and positive transfer-fee reserve are required." }, { status: 503 });
  }
  if (!isPaystackKeyCompatibleWithDeployment(process.env.VERCEL_ENV, secretKey)) {
    return NextResponse.json({ error: "Paystack key mode does not match this deployment environment." }, { status: 503 });
  }
  if (process.env.COREVIA_TILL_FEE_TRANSFER_READY !== "true" || process.env.COREVIA_PAYSTACK_FLOAT_READY !== "true") {
    return NextResponse.json({ error: "Till settlement readiness and protected float approval are required." }, { status: 503 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const locks = await tx.$queryRaw<Array<{ locked: boolean }>>`
        SELECT pg_try_advisory_xact_lock(hashtext('corevia-till-settlement-worker')) AS locked
      `;
      if (!locks[0]?.locked) return { skipped: "another_worker_running" };

      const unresolvedBatch = await tx.coreviaTillSettlementBatch.findFirst({
        where: { status: { in: ["PROCESSING", "REVIEW"] } },
        orderBy: { initiatedAt: "asc" },
      });
      if (unresolvedBatch?.status === "REVIEW") {
        return { skipped: "manual_review_blocks_further_till_transfers", reference: unresolvedBatch.reference };
      }
      if (unresolvedBatch) {
        const providerStatus = await verifyTransfer(secretKey, unresolvedBatch.reference, money(unresolvedBatch.amount));
        if (!providerStatus) return { skipped: "existing_batch_verification_unconfirmed", reference: unresolvedBatch.reference };
        const terminal = providerStatus === "success" ? "SETTLED"
          : providerStatus === "failed" ? "FAILED"
          : providerStatus === "reversed" ? "REVERSED" : null;
        if (!terminal) return { skipped: "existing_batch_still_pending", reference: unresolvedBatch.reference };
        await tx.coreviaTillSettlementBatch.updateMany({
          where: { id: unresolvedBatch.id, status: "PROCESSING" },
          data: { status: terminal, settledAt: new Date(), lastError: null },
        });
        await tx.coreviaTillSettlement.updateMany({
          where: { batchId: unresolvedBatch.id, status: { in: terminal === "REVERSED" ? ["PROCESSING", "REVIEW", "SETTLED"] : ["PROCESSING", "REVIEW"] } },
          data: { status: terminal, settledAt: new Date(), lastError: null },
        });
        return { outcome: terminal.toLowerCase(), reference: unresolvedBatch.reference };
      }

      const unresolvedChild = await tx.coreviaTillSettlement.findFirst({
        where: { batchId: null, status: { in: ["PROCESSING", "REVIEW"] } },
        orderBy: { initiatedAt: "asc" },
      });
      if (unresolvedChild?.status === "PROCESSING") {
        const providerStatus = await verifyTransfer(secretKey, unresolvedChild.reference, money(unresolvedChild.amount));
        if (!providerStatus) return { skipped: "existing_transfer_verification_unconfirmed", reference: unresolvedChild.reference };
        const terminal = providerStatus === "success" ? "SETTLED"
          : providerStatus === "failed" ? "FAILED"
          : providerStatus === "reversed" ? "REVERSED" : null;
        if (!terminal) return { skipped: "existing_transfer_still_pending", reference: unresolvedChild.reference };
        await tx.coreviaTillSettlement.updateMany({
          where: { id: unresolvedChild.id, status: "PROCESSING" },
          data: { status: terminal, settledAt: new Date(), lastError: null },
        });
        return { outcome: terminal.toLowerCase(), reference: unresolvedChild.reference };
      }
      if (unresolvedChild?.status === "REVIEW") {
        const safelyRecoverable = unresolvedChild.lastError === MINIMUM_REJECTION && !unresolvedChild.transferCode;
        if (!safelyRecoverable) {
          return { skipped: "manual_review_blocks_further_till_transfers", reference: unresolvedChild.reference };
        }
        await tx.coreviaTillSettlement.updateMany({
          where: { id: unresolvedChild.id, status: "REVIEW", transferCode: null, lastError: MINIMUM_REJECTION },
          data: { status: "PENDING", lastError: null },
        });
      }

      const candidates = await tx.coreviaTillSettlement.findMany({
        where: { status: "PENDING", batchId: null, currency: "KES" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        take: 100,
      });
      if (!candidates.length) return { skipped: "no_pending_company_settlements" };

      const amounts = candidates.map((item) => money(item.amount));
      const selection = selectTillBatchAmount(amounts);
      if (!selection.eligible) {
        return { skipped: "below_provider_minimum_deferred", queuedAmountKsh: selection.amountKsh, minimumKsh: 5 };
      }
      const selected = candidates.slice(0, selection.count);
      const totalKsh = money(selected.reduce((sum, item) => sum + money(item.amount), 0));
      if (totalKsh !== selection.amountKsh || selected.some((item) => !Number.isFinite(money(item.amount)) || money(item.amount) <= 0)) {
        return { skipped: "invalid_batch_amounts" };
      }

      const [balanceResponse, walletLiabilities, pendingPayouts, queuedTill] = await Promise.all([
        fetch("https://api.paystack.co/balance", {
          headers: { Authorization: `Bearer ${secretKey}` }, cache: "no-store", signal: AbortSignal.timeout(12000),
        }),
        tx.wallet.aggregate({ _sum: { balance: true } }),
        tx.withdrawal.aggregate({ where: { status: { in: ["PENDING", "PROCESSING"] } }, _sum: { netAmount: true } }),
        tx.coreviaTillSettlement.aggregate({
          where: { status: { in: ["PENDING", "PROCESSING", "REVIEW"] }, currency: "KES" },
          _sum: { amount: true },
        }),
      ]);
      if (!balanceResponse.ok) return { skipped: "paystack_balance_unavailable" };
      const balancePayload = await balanceResponse.json();
      const kes = Array.isArray(balancePayload?.data)
        ? balancePayload.data.find((item: { currency?: string }) => String(item.currency ?? "").toUpperCase() === "KES")
        : null;
      const balanceSubunits = Number(kes?.balance);
      const wallets = Number(walletLiabilities._sum.balance ?? 0);
      const payouts = Number(pendingPayouts._sum.netAmount ?? 0);
      const companyQueue = Number(queuedTill._sum.amount ?? 0);
      if ([balanceSubunits, wallets, payouts, companyQueue].some((value) => !Number.isFinite(value) || value < 0)) {
        return { skipped: "invalid_float_data" };
      }
      const floatCheck = evaluateCoreviaTillFloat({
        balanceSubunits, walletLiabilitiesKsh: wallets, pendingPayoutsKsh: payouts,
        queuedTillSettlementsKsh: companyQueue, feeReserveKsh: feeReserve,
      });
      if (balancePayload?.status !== true || !floatCheck.ok) {
        return { skipped: floatCheck.reason ?? "insufficient_protected_float", availableKsh: floatCheck.availableKsh, requiredKsh: floatCheck.requiredKsh };
      }

      const batchId = `cvtb_${randomUUID().replace(/-/g, "")}`;
      const reference = buildTillBatchReference(batchId);
      const batch = await tx.coreviaTillSettlementBatch.create({
        data: {
          id: batchId, reference, amount: totalKsh, currency: "KES",
          recipientCode, status: "PROCESSING", initiatedAt: new Date(), attempts: 1,
        },
      });
      const claimed = await tx.coreviaTillSettlement.updateMany({
        where: { id: { in: selected.map((item) => item.id) }, status: "PENDING", batchId: null },
        data: { status: "PROCESSING", batchId: batch.id, recipientCode, initiatedAt: new Date(), attempts: { increment: 1 }, lastError: null },
      });
      if (claimed.count !== selected.length) throw new Error("Company fee batch claim was incomplete; transaction rolled back.");

      // The reservation is committed before any provider POST. A timeout can therefore
      // never roll back the unique reference and allow a later duplicate transfer.
      return {
        submitBatch: {
          id: batch.id, reference, amountKsh: totalKsh, childCount: selected.length,
          recipientCode,
        },
      };
    }, { maxWait: 10000, timeout: 45000 });
    if (result && "submitBatch" in result && result.submitBatch) {
      const batch = result.submitBatch;
      let response: Response;
      let payload: TransferPayload | null = null;
      try {
        response = await fetch("https://api.paystack.co/transfer", {
          method: "POST",
          headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            source: "balance", amount: Math.round(batch.amountKsh * 100),
            recipient: batch.recipientCode, reference: batch.reference,
            reason: "Corevia Holdings Ltd aggregated company revenue remittance to Till 6959300",
          }),
          cache: "no-store", signal: AbortSignal.timeout(20000),
        });
        try { payload = await response.json() as TransferPayload; } catch { /* ambiguous response */ }
      } catch {
        // Network errors and timeouts are ambiguous: keep the committed reservation PROCESSING.
        return NextResponse.json({
          outcome: "provider_response_ambiguous_reconcile_by_reference",
          reference: batch.reference, amountKsh: batch.amountKsh,
        });
      }

      if (!response.ok || payload?.status !== true || !payload.data?.reference) {
        if (response.status >= 400 && response.status < 500 && payload?.status === false) {
          const error = String(payload.message ?? "Paystack rejected company Till batch.");
          await prisma.$transaction(async (tx) => {
            await tx.coreviaTillSettlementBatch.updateMany({
              where: { id: batch.id, status: "PROCESSING" },
              data: { status: "REVIEW", lastError: error },
            });
            await tx.coreviaTillSettlement.updateMany({
              where: { batchId: batch.id, status: "PROCESSING" },
              data: { status: "REVIEW", lastError: error },
            });
          });
          return NextResponse.json({
            outcome: "provider_rejected_review", reference: batch.reference, amountKsh: batch.amountKsh,
          });
        }
        // 5xx, malformed responses and other ambiguous outcomes must not release the reservation.
        return NextResponse.json({
          outcome: "provider_response_ambiguous_reconcile_by_reference",
          reference: batch.reference, amountKsh: batch.amountKsh,
        });
      }

      if (!matchesTillTransfer(
        { reference: batch.reference, amountKsh: batch.amountKsh, currency: "KES" },
        { reference: payload.data.reference, amount: payload.data.amount, currency: payload.data.currency ?? "KES" },
      )) {
        const error = "Provider response did not match batch reference, amount, or currency.";
        await prisma.$transaction(async (tx) => {
          await tx.coreviaTillSettlementBatch.updateMany({
            where: { id: batch.id, status: "PROCESSING" },
            data: { status: "REVIEW", transferCode: payload?.data?.transfer_code ?? null, lastError: error },
          });
          await tx.coreviaTillSettlement.updateMany({
            where: { batchId: batch.id, status: "PROCESSING" },
            data: { status: "REVIEW", lastError: error },
          });
        });
        return NextResponse.json({ outcome: "provider_response_mismatch_review", reference: batch.reference });
      }

      await prisma.coreviaTillSettlementBatch.updateMany({
        where: { id: batch.id, status: "PROCESSING" },
        data: { transferCode: payload.data.transfer_code ?? null, lastError: null },
      });
      return NextResponse.json({
        outcome: "submitted_pending_provider_confirmation",
        reference: batch.reference, amountKsh: batch.amountKsh, childCount: batch.childCount,
      });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("Corevia Till batch settlement worker failed:", error);
    return NextResponse.json({ error: "Till settlement worker failed safely. Any submitted batch remains reserved for reconciliation." }, { status: 500 });
  }
}


/**
 * Durable operational audit for every Till settlement invocation.
 * This wrapper only records the worker's result; it never submits a payment.
 */
export async function GET(request: Request) {
  const startedAt = new Date();
  let response: NextResponse;
  try {
    response = await runTillSettlement(request);
  } catch (error) {
    console.error("Corevia Till settlement invocation failed:", error);
    response = NextResponse.json({ error: "Till settlement worker failed safely." }, { status: 500 });
  }

  try {
    const body = await response.clone().json().catch(() => ({})) as Record<string, unknown>;
    const reference = typeof body.reference === "string" ? body.reference : null;
    const amount = Number(body.amountKsh);
    const outcome = typeof body.outcome === "string" ? body.outcome
      : typeof body.skipped === "string" ? body.skipped
      : response.status >= 400 ? "failed" : "completed";
    await prisma.coreviaTillSettlementRun.create({
      data: {
        id: randomUUID(),
        outcome,
        httpStatus: response.status,
        reference,
        amountKsh: Number.isFinite(amount) && amount >= 0 ? amount : null,
        details: body as never,
        error: typeof body.error === "string" ? body.error : null,
        startedAt,
        completedAt: new Date(),
      },
    });
  } catch (auditError) {
    // Audit persistence must never alter or repeat a payment operation.
    console.error("Corevia Till settlement audit persistence failed:", auditError);
  }

  return response;
}
