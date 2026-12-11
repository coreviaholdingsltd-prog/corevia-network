import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";

const PAYSTACK_VERIFY_URL = "https://api.paystack.co/transaction/verify";

type PaystackPayment = {
  reference?: string;
  amount?: number;
  currency?: string;
  status?: string;
  paid_at?: string | null;
  metadata?: Record<string, unknown> | null;
};

export async function POST(request: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Paystack is not configured." }, { status: 500 });

    const cookieStore = await cookies();
    const session = verifySession(cookieStore.get(sessionCookieName)?.value);
    if (!session) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

    let body: { reference?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 });
    }
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!/^CV-DEP-[A-Za-z0-9-]{8,80}$/.test(reference)) {
      return NextResponse.json({ error: "A valid wallet-deposit reference is required." }, { status: 400 });
    }

    let deposit = await prisma.walletDeposit.findUnique({
      where: { providerReference: reference },
      select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
    });
    if (deposit && deposit.userId !== session.userId) {
      return NextResponse.json({ error: "This deposit belongs to another member." }, { status: 403 });
    }

    let response: Response;
    try {
      response = await fetch(`${PAYSTACK_VERIFY_URL}/${encodeURIComponent(reference)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      console.error("Paystack wallet-deposit verification request failed:", error);
      return NextResponse.json({ error: "Paystack verification is temporarily unavailable. No wallet credit was made." }, { status: 502 });
    }

    let result: { status?: boolean; message?: string; data?: PaystackPayment };
    try { result = await response.json(); } catch {
      return NextResponse.json({ error: "Paystack returned an invalid verification response. No wallet credit was made." }, { status: 502 });
    }
    if (!response.ok || !result.status || !result.data) {
      return NextResponse.json({ error: result.message || "Unable to verify the Paystack deposit." }, { status: 502 });
    }

    const payment = result.data;
    const metadataUserId = typeof payment.metadata?.userId === "string" ? payment.metadata.userId : "";
    const paidCents = Number(payment.amount);
    if (payment.reference !== reference ||
        payment.status !== "success" ||
        payment.currency !== "KES" ||
        !Number.isSafeInteger(paidCents) ||
        paidCents < 10000 ||
        paidCents > 15000000 ||
        payment.metadata?.purpose !== "COREVIA_WALLET_DEPOSIT" ||
        metadataUserId !== session.userId) {
      return NextResponse.json({
        error: "Paystack details do not match this member's wallet deposit. No wallet credit was made.",
        paymentStatus: payment.status ?? "unknown",
      }, { status: 400 });
    }

    if (deposit && paidCents !== Math.round(Number(deposit.amount) * 100)) {
      return NextResponse.json({
        error: "The verified Paystack amount does not match the initialized deposit. No wallet credit was made.",
        paymentStatus: payment.status ?? "unknown",
      }, { status: 400 });
    }

    if (!deposit) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, membershipStatus: true },
      });
      if (!user || user.membershipStatus !== "ACTIVE") {
        return NextResponse.json({ error: "The matching active member account could not be confirmed. No wallet credit was made." }, { status: 403 });
      }
      try {
        deposit = await prisma.walletDeposit.create({
          data: {
            userId: session.userId,
            amount: paidCents / 100,
            provider: "PAYSTACK",
            providerReference: reference,
            status: "PENDING",
          },
          select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
        });
      } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error
          ? String((error as { code?: unknown }).code) : "";
        if (code !== "P2002") throw error;
        deposit = await prisma.walletDeposit.findUnique({
          where: { providerReference: reference },
          select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
        });
        if (!deposit || deposit.userId !== session.userId ||
            Math.round(Number(deposit.amount) * 100) !== paidCents) {
          return NextResponse.json({ error: "A conflicting deposit record exists. No wallet credit was made." }, { status: 409 });
        }
      }
    }

    if (deposit.userId !== session.userId) {
      return NextResponse.json({ error: "This deposit belongs to another member." }, { status: 403 });
    }
    if (deposit.status === "COMPLETED" && deposit.allocationReference) {
      return NextResponse.json({ status: true, alreadyProcessed: true, reference, amount: Number(deposit.amount) });
    }

    const paidAt = payment.paid_at ? new Date(payment.paid_at) : new Date();
    if (Number.isNaN(paidAt.getTime())) {
      return NextResponse.json({ error: "Paystack returned an invalid payment date. No wallet credit was made." }, { status: 400 });
    }

    const allocationReference = `WALLET-DEPOSIT-${reference}`;
    const processed = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "WalletDeposit" WHERE "providerReference" = ${reference} FOR UPDATE
      `;
      if (locked.length !== 1) throw new Error("DEPOSIT_LOCK_FAILED");

      const current = await tx.walletDeposit.findUnique({
        where: { providerReference: reference },
        select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
      });
      if (!current || current.userId !== session.userId) throw new Error("DEPOSIT_NOT_FOUND");
      if (current.status === "COMPLETED" && current.allocationReference) {
        return { alreadyProcessed: true, amount: Number(current.amount) };
      }
      if (current.status !== "PENDING" || current.allocationReference) throw new Error("DEPOSIT_NOT_PENDING");
      if (Math.round(Number(current.amount) * 100) !== Number(payment.amount)) throw new Error("DEPOSIT_AMOUNT_CHANGED");

      await tx.walletDeposit.update({
        where: { id: current.id },
        data: { status: "COMPLETED", verifiedAt: paidAt, allocationReference },
      });
      await tx.wallet.upsert({
        where: { userId: current.userId },
        create: { userId: current.userId, balance: current.amount },
        update: { balance: { increment: current.amount } },
      });
      await tx.walletTransaction.create({
        data: {
          userId: current.userId,
          type: "WALLET_DEPOSIT",
          status: "COMPLETED",
          amount: current.amount,
          reference: `${allocationReference}-WALLET`,
          description: `Verified Paystack wallet deposit ${reference}`,
          completedAt: paidAt,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          ownerType: "MEMBER",
          userId: current.userId,
          amount: current.amount,
          type: "WALLET_DEPOSIT",
          reference: `${allocationReference}-MEMBER`,
          description: `Verified Paystack funds credited to member wallet: ${reference}`,
        },
      });
      return { alreadyProcessed: false, amount: Number(current.amount) };
    }, { maxWait: 30000, timeout: 60000 });

    return NextResponse.json({ status: true, reference, ...processed });
  } catch (error) {
    const code = error instanceof Error ? error.message : "UNKNOWN";
    if (code === "DEPOSIT_NOT_FOUND") return NextResponse.json({ error: "Wallet deposit was not found." }, { status: 404 });
    if (code === "DEPOSIT_NOT_PENDING") return NextResponse.json({ error: "This wallet deposit is not pending. Contact support before retrying." }, { status: 409 });
    console.error("Wallet deposit verification error:", error);
    return NextResponse.json({ error: "Unable to confirm and credit this wallet deposit." }, { status: 500 });
  }
}
