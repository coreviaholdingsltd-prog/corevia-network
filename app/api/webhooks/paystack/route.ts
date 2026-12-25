import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { processMembershipPayment } from "@/lib/membership-payment";
import { processAcademyCoursePayment } from "@/lib/academy-payments";
import { processWalletDepositPayment } from "@/lib/wallet-deposit-payment";
import { processCampaignFundingPayment } from "@/lib/campaign-funding-payment";
import { applyPaystackTransferOutcome } from "@/lib/paystack-transfer-settlement";
import { matchesTillTransfer, resolveTillWebhookStatus, resolveTillBatchWebhookStatus } from "@/lib/corevia-till-settlement";
import { isValidPaystackSignature, isValidPaystackSigningSecretSignature } from "@/lib/paystack-webhook-signature";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";

type PaystackTransferEvent = "transfer.success" | "transfer.failed" | "transfer.reversed";

async function processTransferWebhook(event: {
  event?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    transfer_code?: string;
  };
}, rawBody: string) {
  const eventType = event.event as PaystackTransferEvent;
  const transfer = event.data;
  const reference = String(transfer?.reference ?? "");

  if (!reference || !["transfer.success", "transfer.failed", "transfer.reversed"].includes(eventType)) {
    return { ignored: true };
  }

  const withdrawal = await prisma.withdrawal.findUnique({
    where: { payoutReference: reference },
    select: {
      id: true,
      userId: true,
      amount: true,
      fee: true,
      netAmount: true,
      status: true,
      reference: true,
      payoutReference: true,
    },
  });

  if (!withdrawal) {
    const tillBatch = await prisma.coreviaTillSettlementBatch.findUnique({
      where: { reference },
      select: {
        id: true,
        amount: true,
        currency: true,
        status: true,
      },
    });

    if (tillBatch) {
      if (!matchesTillTransfer(
        { reference, amountKsh: Number(tillBatch.amount), currency: tillBatch.currency },
        transfer ?? {},
      )) {
        throw new Error("Till batch webhook amount or currency did not match the batch transfer.");
      }

      const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
      const terminalStatus = resolveTillBatchWebhookStatus(
        tillBatch.status as import("@/lib/corevia-till-settlement").TillBatchStatus,
        eventType,
      );
      try {
        return await prisma.$transaction(async (tx) => {
          await tx.paystackTransferWebhook.create({
            data: { eventType, transferReference: reference, payloadHash },
          });
          if (!terminalStatus) {
            return { tillBatch: true, processed: false, ignoredTransition: true, currentStatus: tillBatch.status };
          }
          const changed = await tx.coreviaTillSettlementBatch.updateMany({
            where: { id: tillBatch.id, status: tillBatch.status },
            data: {
              status: terminalStatus,
              transferCode: transfer?.transfer_code ?? undefined,
              settledAt: new Date(),
              lastError: null,
            },
          });
          if (changed.count !== 1) {
            return { tillBatch: true, processed: false, concurrentTransition: true };
          }
          const childStatuses = terminalStatus === "REVERSED"
            ? ["PROCESSING", "REVIEW", "SETTLED"]
            : ["PROCESSING", "REVIEW"];
          const children = await tx.coreviaTillSettlement.updateMany({
            where: { batchId: tillBatch.id, status: { in: childStatuses } },
            data: {
              status: terminalStatus,
              settledAt: new Date(),
              lastError: null,
            },
          });
          return { tillBatch: true, processed: true, outcome: terminalStatus, childCount: children.count };
        });
      } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code) : "";
        if (code === "P2002") {
          const existing = await prisma.paystackTransferWebhook.findFirst({
            where: { OR: [{ payloadHash }, { transferReference: reference, eventType }] },
            select: { id: true },
          });
          if (existing) return { duplicate: true };
        }
        throw error;
      }
    }

    const tillSettlement = await prisma.coreviaTillSettlement.findUnique({
      where: { reference },
      select: { id: true, amount: true, currency: true, status: true },
    });
    if (!tillSettlement) {
      console.warn("Paystack transfer webhook has no matching withdrawal or Till settlement:", reference);
      return { unmatched: true };
    }

    if (!matchesTillTransfer(
      { reference, amountKsh: Number(tillSettlement.amount), currency: tillSettlement.currency },
      transfer ?? {},
    )) {
      throw new Error("Till transfer webhook amount or currency did not match the queued settlement.");
    }

    const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
    const terminalStatus = resolveTillWebhookStatus(
      tillSettlement.status as import("@/lib/corevia-till-settlement").TillSettlementStatus,
      eventType,
    );
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.paystackTransferWebhook.create({
          data: { eventType, transferReference: reference, payloadHash },
        });
        if (!terminalStatus) {
          return { tillSettlement: true, processed: false, ignoredTransition: true, currentStatus: tillSettlement.status };
        }
        const changed = await tx.coreviaTillSettlement.updateMany({
          where: { id: tillSettlement.id, status: tillSettlement.status },
          data: {
            status: terminalStatus,
            transferCode: transfer?.transfer_code ?? undefined,
            settledAt: new Date(),
            lastError: null,
          },
        });
        return { tillSettlement: true, processed: changed.count === 1, outcome: terminalStatus };
      });
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code) : "";
      if (code === "P2002") {
        const existing = await prisma.paystackTransferWebhook.findFirst({
          where: { OR: [{ payloadHash }, { transferReference: reference, eventType }] },
          select: { id: true },
        });
        if (existing) return { duplicate: true };
      }
      throw error;
    }
  }

  const expectedAmount = Math.round(Number(withdrawal.netAmount) * 100);
  if (
    String(transfer?.currency ?? "").toUpperCase() !== "KES" ||
    Number(transfer?.amount) !== expectedAmount
  ) {
    console.error("Paystack transfer webhook amount/currency mismatch:", {
      reference,
      currency: transfer?.currency,
      amount: transfer?.amount,
    });
    throw new Error("Transfer webhook amount or currency did not match the withdrawal.");
  }

  const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.paystackTransferWebhook.create({
        data: {
          eventType,
          transferReference: reference,
          payloadHash,
        },
      });

      const outcome = eventType === "transfer.success"
        ? "success"
        : eventType === "transfer.reversed" ? "reversed" : "failed";

      return applyPaystackTransferOutcome(tx, {
        id: withdrawal.id,
        userId: withdrawal.userId,
        amount: Number(withdrawal.amount),
        fee: Number(withdrawal.fee),
        reference: withdrawal.reference,
      }, outcome, transfer?.transfer_code ?? undefined);
    });
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
    if (code === "P2002") {
      const existing = await prisma.paystackTransferWebhook.findFirst({
        where: {
          OR: [
            { payloadHash },
            { transferReference: reference, eventType },
          ],
        },
        select: { id: true },
      });
      if (existing) return { duplicate: true };
    }
    throw error;
  }
}

export async function POST(request: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return NextResponse.json(
        { error: "Paystack is not configured." },
        { status: 500 },
      );
    }
    if (!isPaystackKeyCompatibleWithDeployment(process.env.VERCEL_ENV, secretKey)) {
      console.error("Paystack webhook rejected: secret-key mode does not match the deployment environment.");
      return NextResponse.json(
        { error: "Paystack key mode does not match this deployment environment." },
        { status: 503 },
      );
    }

    const rawBody = await request.text();
    const signingSecretHeader = request.headers.get("Paystack-Signature");

    if (signingSecretHeader) {
      const webhookSigningSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
      if (
        !webhookSigningSecret ||
        !isValidPaystackSigningSecretSignature(
          rawBody,
          signingSecretHeader,
          webhookSigningSecret,
        )
      ) {
        return NextResponse.json(
          { error: "Invalid Paystack signing-secret signature." },
          { status: 401 },
        );
      }
    } else {
      const legacySignature = request.headers.get("x-paystack-signature");
      if (!isValidPaystackSignature(rawBody, legacySignature, secretKey)) {
        return NextResponse.json(
          { error: "Missing or invalid Paystack signature." },
          { status: 401 },
        );
      }
    }

    const event = JSON.parse(rawBody);

    if (
      event.event === "transfer.success" ||
      event.event === "transfer.failed" ||
      event.event === "transfer.reversed"
    ) {
      const result = await processTransferWebhook(event, rawBody);
      console.log("Corevia Paystack transfer webhook processed:", result);
    } else if (event.event === "charge.success") {
      const payment = event.data;
      const purpose =
        typeof payment?.metadata?.purpose === "string"
          ? payment.metadata.purpose
          : "";

      if (purpose === "COREVIA_NETWORK_MEMBERSHIP") {
        const result = await processMembershipPayment({
          reference: String(payment.reference ?? ""),
          amount: Number(payment.amount ?? 0),
          currency: String(payment.currency ?? ""),
          status: String(payment.status ?? ""),
          paid_at: payment.paid_at ?? null,
          metadata: payment.metadata ?? null,
        });
        console.log("Corevia membership webhook processed:", result);
      } else if (purpose === "COREVIA_ACADEMY_COURSE") {
        const result = await processAcademyCoursePayment({
          reference: String(payment.reference ?? ""),
          amount: Number(payment.amount ?? 0),
          currency: String(payment.currency ?? ""),
          status: String(payment.status ?? ""),
          paid_at: payment.paid_at ?? null,
          metadata: payment.metadata ?? null,
        });
        console.log("Corevia Academy payment processed:", result);
      } else if (purpose === "COREVIA_BUSINESS_CAMPAIGN_FUNDING") {
        const result = await processCampaignFundingPayment({
          reference: String(payment.reference ?? ""),
          amount: Number(payment.amount ?? 0),
          currency: String(payment.currency ?? ""),
          status: String(payment.status ?? ""),
          paid_at: payment.paid_at ?? null,
          metadata: payment.metadata ?? null,
        });
        console.log("Corevia campaign funding webhook processed:", result);
      } else if (purpose === "COREVIA_WALLET_DEPOSIT") {
        const result = await processWalletDepositPayment({
          reference: String(payment.reference ?? ""),
          amount: Number(payment.amount ?? 0),
          currency: String(payment.currency ?? ""),
          status: String(payment.status ?? ""),
          paid_at: payment.paid_at ?? null,
          metadata: payment.metadata ?? null,
        });
        console.log("Corevia wallet deposit webhook processed:", result);
      } else {
        console.log("Paystack payment ignored:", {
          reference: payment?.reference,
          purpose,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paystack webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
