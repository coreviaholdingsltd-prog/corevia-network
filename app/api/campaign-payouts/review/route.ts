import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCampaignAdmin } from "@/lib/campaign-admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });
  try {
    const allocations = await prisma.campaignPayoutAllocation.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true, proposalId: true, contributorId: true, amountKsh: true,
        currency: true, status: true, processorStatus: true, beneficiaryPhone: true,
        recipientVerifiedAt: true, recipientVerifiedBy: true, releaseApprovedAt: true,
        releaseApprovedBy: true, payoutReference: true, providerTransferCode: true,
        lastError: true, createdAt: true,
        proposal: { select: { businessName: true, status: true, riskStatus: true } },
        contributor: { select: { name: true, email: true } },
        deliverySubmission: { select: { title: true, status: true, reviewedBy: true, reviewedAt: true } },
      },
    });
    return NextResponse.json({ staffEmail: access.user.email, allocations });
  } catch (error) {
    console.error("Campaign payout review queue failed:", error);
    return NextResponse.json({ error: "Campaign payout queue is temporarily unavailable." }, { status: 503 });
  }
}
