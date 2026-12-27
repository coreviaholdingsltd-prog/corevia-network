import { NextResponse } from "next/server";
import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Paystack is not configured." }, { status: 503 });
    if (!isPaystackKeyCompatibleWithDeployment(process.env.VERCEL_ENV, secretKey)) {
      return NextResponse.json({ error: "Paystack key mode does not match this deployment environment." }, { status: 503 });
    }

    const cookieStore = await cookies();
    const session = verifySession(cookieStore.get(sessionCookieName)?.value);
    if (!session) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Invalid campaign checkout request." }, { status: 400 }); }
    const proposalId = typeof body.proposalId === "string" ? body.proposalId.trim() : "";
    if (!proposalId || proposalId.length > 128) return NextResponse.json({ error: "A valid campaign proposal reference is required." }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true },
    });
    if (!user) return NextResponse.json({ error: "Member account not found." }, { status: 404 });

    const proposal = await prisma.businessCampaignProposal.findUnique({
      where: { id: proposalId },
      select: {
        id: true, ownerUserId: true, contactEmail: true, status: true, riskStatus: true,
        budgetKsh: true, serviceFeeKsh: true, totalAmountKsh: true,
      },
    });
    if (!proposal) return NextResponse.json({ error: "Campaign proposal not found." }, { status: 404 });
    if (proposal.ownerUserId !== user.id || proposal.contactEmail.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "Only the account that submitted this proposal can fund it." }, { status: 403 });
    }
    if (proposal.status !== "APPROVED" || proposal.riskStatus !== "CLEAR") {
      return NextResponse.json({ error: "This proposal must be approved and clear screening before checkout." }, { status: 409 });
    }

    const grossAmount = Number(proposal.budgetKsh);
    const fee = Number(proposal.serviceFeeKsh);
    const total = Number(proposal.totalAmountKsh);
    const contributorBudget = Math.round((total - fee + Number.EPSILON) * 100) / 100;
    if (!Number.isFinite(grossAmount) || grossAmount <= 0 || !Number.isFinite(fee) || fee < 0 ||
        !Number.isFinite(total) || Math.abs(total - grossAmount) > 0.01 ||
        !Number.isFinite(contributorBudget) || contributorBudget <= 0 ||
        Math.abs(total - contributorBudget - fee) > 0.01 ||
        !Number.isSafeInteger(Math.round(total * 100))) {
      return NextResponse.json({ error: "The approved campaign pricing is invalid. Contact Corevia for review." }, { status: 409 });
    }

    const reference = `CV-CAM-${Date.now()}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const reservation = await prisma.$transaction(async (tx) => {
      // Serialize concurrent checkout attempts for this proposal so only one
      // pending provider reference can be issued at a time.
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "BusinessCampaignProposal" WHERE "id" = ${proposalId} FOR UPDATE
      `;
      if (locked.length !== 1) return { error: "Campaign proposal was not found.", status: 404 as const };
      const prior = await tx.campaignFundingPayment.findFirst({
        where: { proposalId, status: { in: ["PAID", "PENDING"] } },
        orderBy: { createdAt: "desc" },
        select: { status: true, providerReference: true },
      });
      if (prior?.status === "PAID") return { error: "This campaign already has verified funding.", status: 409 as const };
      if (prior?.status === "PENDING") {
        return { error: "A campaign payment is already pending. Verify its status before starting another checkout.", reference: prior.providerReference, status: 409 as const };
      }
      const saved = await tx.campaignFundingPayment.create({
        data: {
          proposalId,
          provider: "PAYSTACK",
          providerReference: reference,
          currency: "KES",
          totalAmountKsh: total,
          contributorBudgetKsh: contributorBudget,
          serviceFeeKsh: fee,
          status: "PENDING",
        },
        select: { id: true },
      });
      return { saved };
    }, { isolationLevel: "Serializable", maxWait: 10000, timeout: 15000 });
    if ("error" in reservation) {
      return NextResponse.json({ error: reservation.error, reference: "reference" in reservation ? reservation.reference : undefined }, { status: reservation.status });
    }
    const saved = reservation.saved;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(total * 100),
        reference,
        currency: "KES",
        callback_url: `${siteUrl}/business-campaigns?funding=${encodeURIComponent(reference)}`,
        metadata: {
          purpose: "COREVIA_BUSINESS_CAMPAIGN_FUNDING",
          paymentId: saved.id,
          proposalId,
          userId: user.id,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.status || !data?.data?.authorization_url || data.data.reference !== reference) {
      console.error("Campaign Paystack initialization could not be confirmed:", { reference, httpStatus: response.status, message: data?.message });
      return NextResponse.json({
        error: "Paystack could not confirm checkout initialization. Do not start another payment; check this reference first.",
        reference,
      }, { status: 502 });
    }
    return NextResponse.json({ status: true, authorization_url: data.data.authorization_url, reference });
  } catch (error) {
    console.error("Campaign funding checkout failed:", error);
    return NextResponse.json({ error: "Unable to initialize campaign funding. Check pending payment status before retrying." }, { status: 503 });
  }
}
