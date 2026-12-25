import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";
import { processCampaignFundingPayment } from "@/lib/campaign-funding-payment";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const session = verifySession(cookieStore.get(sessionCookieName)?.value);
    if (!session) return NextResponse.json({ error: "Please sign in to verify campaign funding." }, { status: 401 });

    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 }); }
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!reference) return NextResponse.json({ error: "Payment reference is required." }, { status: 400 });

    const saved = await prisma.campaignFundingPayment.findUnique({
      where: { providerReference: reference },
      include: { proposal: { select: { ownerUserId: true } } },
    });
    if (!saved) return NextResponse.json({ error: "Campaign funding reference was not found." }, { status: 404 });
    if (saved.proposal.ownerUserId !== session.userId) return NextResponse.json({ error: "This campaign payment belongs to another account." }, { status: 403 });
    if (saved.status === "PAID") return NextResponse.json({ ok: true, status: "PAID", alreadyProcessed: true, proposalId: saved.proposalId });

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Paystack is not configured." }, { status: 503 });
    if (!isPaystackKeyCompatibleWithDeployment(process.env.VERCEL_ENV, secretKey)) {
      return NextResponse.json({ error: "Paystack key mode does not match this deployment environment." }, { status: 503 });
    }
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.status || !data?.data) {
      return NextResponse.json({ error: data?.message || "Unable to verify campaign funding." }, { status: 502 });
    }
    if (data.data.reference !== reference) return NextResponse.json({ error: "Paystack reference did not match." }, { status: 400 });

    const result = await processCampaignFundingPayment({
      reference: String(data.data.reference),
      amount: Number(data.data.amount),
      currency: String(data.data.currency),
      status: String(data.data.status),
      paid_at: data.data.paid_at ?? null,
      metadata: data.data.metadata ?? null,
    }, session.userId);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Campaign funding verification failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to verify campaign funding." }, { status: 400 });
  }
}
