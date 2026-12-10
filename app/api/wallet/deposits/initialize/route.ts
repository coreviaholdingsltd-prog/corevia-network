import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";

const PAYSTACK_URL = "https://api.paystack.co/transaction/initialize";
const MIN_DEPOSIT_KES = 100;
const MAX_DEPOSIT_KES = 150000;

export async function POST(request: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      return NextResponse.json({ error: "Paystack is not configured." }, { status: 500 });
    }

    const cookieStore = await cookies();
    const session = verifySession(cookieStore.get(sessionCookieName)?.value);
    if (!session) {
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, membershipStatus: true },
    });
    if (!user) return NextResponse.json({ error: "Member account not found." }, { status: 404 });
    if (user.membershipStatus !== "ACTIVE") {
      return NextResponse.json({ error: "An active membership is required to deposit into the wallet." }, { status: 403 });
    }

    let body: { amount?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Send a valid JSON request." }, { status: 400 });
    }
    const amount = typeof body.amount === "number" || typeof body.amount === "string"
      ? Number(body.amount) : Number.NaN;
    const cents = Math.round(amount * 100);
    if (!Number.isFinite(amount) || !Number.isSafeInteger(cents) ||
        Math.abs(amount * 100 - cents) > 0.0000001 ||
        amount < MIN_DEPOSIT_KES || amount > MAX_DEPOSIT_KES) {
      return NextResponse.json({
        error: `Enter a deposit between KES ${MIN_DEPOSIT_KES.toLocaleString("en-KE")} and KES ${MAX_DEPOSIT_KES.toLocaleString("en-KE")}, with no more than two decimal places.`,
      }, { status: 400 });
    }

    const reference = `CV-DEP-${Date.now()}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    await prisma.walletDeposit.create({
      data: { userId: user.id, amount, provider: "PAYSTACK", providerReference: reference, status: "PENDING" },
    });

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    let response: Response;
    try {
      response = await fetch(PAYSTACK_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          amount: cents,
          reference,
          currency: "KES",
          callback_url: `${siteUrl}/wallet?deposit=${encodeURIComponent(reference)}`,
          metadata: { purpose: "COREVIA_WALLET_DEPOSIT", userId: user.id },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      console.error("Paystack wallet-deposit initialization request failed:", error);
      return NextResponse.json({
        error: "Paystack could not be reached. No wallet credit was made. Keep this reference for support and do not make a second payment until its status is checked.",
        reference,
      }, { status: 502 });
    }

    let data: { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } };
    try { data = await response.json(); } catch {
      return NextResponse.json({
        error: "Paystack returned an invalid response. No wallet credit was made; check this reference before retrying.",
        reference,
      }, { status: 502 });
    }

    if (!response.ok || !data.status || !data.data?.authorization_url || data.data.reference !== reference) {
      console.error("Paystack wallet-deposit initialization failed:", { httpStatus: response.status, reference, message: data.message });
      return NextResponse.json({
        error: data.message || "Unable to confirm Paystack checkout initialization. No wallet credit was made; check this reference before retrying.",
        reference,
      }, { status: 502 });
    }

    return NextResponse.json({ status: true, reference, authorization_url: data.data.authorization_url });
  } catch (error) {
    console.error("Wallet deposit initialization error:", error);
    return NextResponse.json({ error: "Unable to start the wallet deposit." }, { status: 500 });
  }
}
