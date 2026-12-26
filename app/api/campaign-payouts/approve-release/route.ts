import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCampaignAdmin } from "@/lib/campaign-admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";

export async function POST(request: Request) {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid campaign payout release request." }, { status: 400 }); }

  const allocationId = clean(body.allocationId);
  const evidence = clean(body.releaseApprovalEvidence);
  if (!allocationId || evidence.length < 30 || evidence.length > 2000) {
    return NextResponse.json({ error: "Provide the allocation and at least 30 characters describing the independent funding, delivery and beneficiary release checks." }, { status: 400 });
  }

  const allocation = await prisma.campaignPayoutAllocation.findUnique({
    where: { id: allocationId },
    select: {
      id: true, status: true, payoutReference: true,
      recipientVerifiedAt: true, recipientVerifiedBy: true,
      recipientVerificationEvidence: true, recipientCode: true, beneficiaryPhone: true,
      releaseApprovedAt: true, releaseApprovedBy: true,
      deliverySubmission: { select: { reviewedBy: true, status: true } },
    },
  });
  if (!allocation) return NextResponse.json({ error: "Campaign payout allocation not found." }, { status: 404 });
  if (
    allocation.status !== "HELD" || allocation.payoutReference ||
    !allocation.recipientVerifiedAt || !allocation.recipientVerifiedBy ||
    !allocation.recipientVerificationEvidence || !allocation.recipientCode ||
    !allocation.beneficiaryPhone || allocation.deliverySubmission.status !== "ACCEPTED"
  ) {
    return NextResponse.json({ error: "The payout is not ready for independent release approval." }, { status: 409 });
  }
  const approver = access.user.email.toLowerCase();
  const distinct = new Set([
    allocation.deliverySubmission.reviewedBy?.toLowerCase(),
    allocation.recipientVerifiedBy.toLowerCase(),
    approver,
  ].filter(Boolean));
  if (distinct.size !== 3) {
    return NextResponse.json({ error: "Delivery reviewer, beneficiary verifier and release approver must be three different staff accounts." }, { status: 409 });
  }
  if (allocation.releaseApprovedAt || allocation.releaseApprovedBy) {
    return NextResponse.json({ error: "This payout already has a release decision recorded." }, { status: 409 });
  }

  const saved = await prisma.campaignPayoutAllocation.updateMany({
    where: {
      id: allocation.id,
      status: "HELD",
      payoutReference: null,
      recipientVerifiedAt: { not: null },
      releaseApprovedAt: null,
      releaseApprovedBy: null,
    },
    data: {
      releaseApprovedAt: new Date(),
      releaseApprovedBy: access.user.email,
      releaseApprovalEvidence: evidence,
      processorStatus: "queued",
      lastError: null,
    },
  });
  if (saved.count !== 1) return NextResponse.json({ error: "The allocation changed before release approval was saved." }, { status: 409 });

  return NextResponse.json({
    releaseApproved: true,
    allocationId,
    message: "Independent release approval recorded. The Preview-only scheduled processor will still recheck funding, budget, delivery, recipient and provider state before submitting a test transfer.",
  });
}
