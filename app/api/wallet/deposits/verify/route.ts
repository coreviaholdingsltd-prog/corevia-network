import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sessionCookieName, verifySession } from "@/lib/session";
import { processWalletDepositPayment } from "@/lib/wallet-deposit-payment";

const PAYSTACK_VERIFY_URL = "https://api.paystack.co/transaction/verify";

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

    let result: { status?: boolean; message?: string; data?: Record<string, unknown> };
    try { result = await response.json(); } catch {
      return NextResponse.json({ error: "Paystack returned an invalid verification response. No wallet credit was made." }, { status: 502 });
    }
    if (!response.ok || !result.status || !result.data) {
      return NextResponse.json({ error: result.message || "Unable to verify the Paystack deposit." }, { status: 502 });
    }

    const payment = result.data;
    if (String(payment.reference ?? "") !== reference) {
      return NextResponse.json({ error: "Paystack reference does not match this wallet deposit. No wallet credit was made." }, { status: 400 });
    }
    const processed = await processWalletDepositPayment({
      reference: String(payment.reference ?? ""),
      amount: Number(payment.amount ?? 0),
      currency: String(payment.currency ?? ""),
      status: String(payment.status ?? ""),
      paid_at: typeof payment.paid_at === "string" ? payment.paid_at : null,
      metadata: payment.metadata && typeof payment.metadata === "object"
        ? payment.metadata as Record<string, unknown> : null,
    }, session.userId);

    return NextResponse.json({ status: true, reference, ...processed });
  } catch (error) {
    const code = error instanceof Error ? error.message : "UNKNOWN";
    if (code === "No initialized wallet deposit was found for this reference.") {
      return NextResponse.json({ error: code }, { status: 404 });
    }
    if (code === "Wallet deposit belongs to another member." ||
        code === "Wallet deposit member metadata does not match.") {
      return NextResponse.json({ error: code }, { status: 403 });
    }
    if (code === "DEPOSIT_NOT_PENDING") {
      return NextResponse.json({ error: "This wallet deposit is not pending. Contact support before retrying." }, { status: 409 });
    }
    if (code.includes("not successful") || code.includes("must be in KES") ||
        code.includes("amount") || code.includes("marked as") ||
        code.includes("reference") || code.includes("date is invalid")) {
      return NextResponse.json({ error: code }, { status: 400 });
    }
    console.error("Wallet deposit verification error:", error);
    return NextResponse.json({ error: "Unable to confirm and credit this wallet deposit." }, { status: 500 });
  }
}
