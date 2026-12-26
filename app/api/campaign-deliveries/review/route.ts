import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCampaignAdmin } from "@/lib/campaign-admin-auth";
import { isCampaignWriteConflict } from "@/lib/corevia-campaign-write-conflict.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
const money = (value: unknown) => Math.round(Number(value) * 100) / 100;

/**
 * Staff review of submitted campaign evidence.
 * Acceptance creates a HELD payout allocation; it never releases funds.
 */
export async function GET() {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });
  try {
    const deliveries = await prisma.campaignDeliverySubmission.findMany({
      where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
      orderBy: { submittedAt: "asc" },
      take: 100,
      select: {
        id: true, proposalId: true, contributorId: true, assignmentId: true,
        title: true, description: true, evidenceUrls: true, status: true,
        submittedAt: true,
        proposal: { select: { businessName: true, status: true, riskStatus: true } },
        contributor: { select: { name: true, email: true } },
        assignment: { select: { amountKsh: true, currency: true, status: true } },
      },
    });
    return NextResponse.json({ deliveries });
  } catch (error) {
    console.error("Campaign delivery review queue failed:", error);
    return NextResponse.json({ error: "Delivery review queue is temporarily unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid delivery review." }, { status: 400 }); }

  const deliveryId = clean(body.deliveryId);
  const decision = clean(body.decision).toUpperCase();
  const reviewNotes = clean(body.reviewNotes);
  if (!deliveryId || !["ACCEPT", "REJECT"].includes(decision)) {
    return NextResponse.json({ error: "Choose a delivery and ACCEPT or REJECT decision." }, { status: 400 });
  }
  if (reviewNotes.length > 4000) {
    return NextResponse.json({ error: "Review notes must be 4,000 characters or fewer." }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const delivery = await tx.campaignDeliverySubmission.findUnique({
        where: { id: deliveryId },
        select: {
          id: true, proposalId: true, contributorId: true, assignmentId: true,
          status: true, evidenceUrls: true, reviewedBy: true,
        },
      });
      if (!delivery) return { error: "Delivery submission not found.", status: 404 };

      const existingPayout = await tx.campaignPayoutAllocation.findUnique({
        where: { deliverySubmissionId: delivery.id },
        select: { id: true, status: true, amountKsh: true },
      });
      if (delivery.status === "ACCEPTED" && existingPayout) {
        return { accepted: true as const, idempotent: true as const, payout: existingPayout };
      }
      if (!["SUBMITTED", "UNDER_REVIEW"].includes(delivery.status)) {
        return { error: "This delivery has already been reviewed or is no longer eligible.", status: 409 };
      }
      if (delivery.evidenceUrls.length < 1) {
        return { error: "Delivery evidence is required before review.", status: 409 };
      }
      if (delivery.reviewedBy && delivery.reviewedBy.toLowerCase() === access.user.email.toLowerCase()) {
        return { error: "This delivery has already been reviewed by this staff account.", status: 409 };
      }

      if (decision === "REJECT") {
        const changed = await tx.campaignDeliverySubmission.updateMany({
          where: { id: delivery.id, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
          data: {
            status: "REJECTED",
            reviewedAt: new Date(),
            reviewedBy: access.user.email,
            reviewNotes: reviewNotes || null,
          },
        });
        if (changed.count !== 1) return { error: "Delivery changed during review. Refresh and try again.", status: 409 };
        return { accepted: false as const, deliveryStatus: "REJECTED" };
      }

      if (!delivery.assignmentId) {
        return { error: "This delivery is not linked to an accepted contributor assignment.", status: 409 };
      }

      // Serialize approvals for this proposal so two deliveries cannot spend
      // the same remaining contributor budget concurrently.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${delivery.proposalId}))`;

      const assignment = await tx.campaignContributorAssignment.findFirst({
        where: {
          id: delivery.assignmentId,
          proposalId: delivery.proposalId,
          contributorId: delivery.contributorId,
          status: "ACCEPTED",
          currency: "KES",
        },
        select: { id: true, amountKsh: true },
      });
      if (!assignment) {
        return { error: "A matching accepted KES assignment is required before delivery acceptance.", status: 409 };
      }

      const proposal = await tx.businessCampaignProposal.findUnique({
        where: { id: delivery.proposalId },
        select: {
          id: true, status: true, riskStatus: true,
          fundingPayments: {
            where: { status: "PAID", verifiedAt: { not: null }, currency: "KES" },
            orderBy: { verifiedAt: "desc" },
            take: 2,
            select: { id: true, contributorBudgetKsh: true, totalAmountKsh: true, serviceFeeKsh: true },
          },
        },
      });
      if (!proposal || proposal.status !== "APPROVED" || proposal.riskStatus !== "CLEAR") {
        return { error: "Campaign approval or risk clearance is missing. Delivery remains unaccepted.", status: 409 };
      }
      if (proposal.fundingPayments.length !== 1) {
        return { error: "Exactly one verified paid KES funding record is required. Delivery remains unaccepted.", status: 409 };
      }

      const payment = proposal.fundingPayments[0];
      const fundedBudget = money(payment.contributorBudgetKsh);
      const paidTotal = money(Number(payment.contributorBudgetKsh) + Number(payment.serviceFeeKsh));
      if (
        !Number.isFinite(fundedBudget) || fundedBudget <= 0 ||
        Math.abs(money(payment.totalAmountKsh) - paidTotal) > 0.01
      ) {
        return { error: "Campaign funding totals do not reconcile. Delivery remains unaccepted.", status: 409 };
      }

      const amountKsh = money(assignment.amountKsh);
      const allocated = await tx.campaignPayoutAllocation.aggregate({
        where: {
          proposalId: proposal.id,
          status: { notIn: ["FAILED", "CANCELLED"] },
        },
        _sum: { amountKsh: true },
      });
      const alreadyAllocated = money(allocated._sum.amountKsh ?? 0);
      const remaining = money(fundedBudget - alreadyAllocated);
      if (!Number.isFinite(amountKsh) || amountKsh <= 0 || amountKsh > remaining) {
        return { error: "The contributor allocation exceeds the remaining verified campaign budget.", status: 409 };
      }

      const changed = await tx.campaignDeliverySubmission.updateMany({
        where: { id: delivery.id, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
        data: {
          status: "ACCEPTED",
          reviewedAt: new Date(),
          reviewedBy: access.user.email,
          reviewNotes: reviewNotes || null,
        },
      });
      if (changed.count !== 1) return { error: "Delivery changed during review. Refresh and try again.", status: 409 };

      const payout = await tx.campaignPayoutAllocation.create({
        data: {
          proposalId: proposal.id,
          contributorId: delivery.contributorId,
          deliverySubmissionId: delivery.id,
          amountKsh,
          currency: "KES",
          status: "HELD",
          processorStatus: "queued",
        },
        select: { id: true, status: true, amountKsh: true },
      });
      return { accepted: true as const, idempotent: false as const, payout };
    }, { isolationLevel: "Serializable", maxWait: 10000, timeout: 20000 });

    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    if ("accepted" in result && result.accepted) {
      return NextResponse.json({
        delivery: "ACCEPTED",
        payout: result.payout,
        idempotent: result.idempotent,
        message: "Delivery accepted and a HELD campaign payout allocation was recorded. Recipient verification and separate release checks must pass before any transfer.",
      });
    }
    return NextResponse.json({
      delivery: "REJECTED",
      message: "Delivery rejected. No payout allocation was created.",
    });
  } catch (error) {
    if (isCampaignWriteConflict(error)) {
      return NextResponse.json({ error: "Another staff update was saved at the same time. Refresh the delivery before trying again." }, { status: 409 });
    }
    console.error("Corevia campaign delivery review failed:", error);
    return NextResponse.json({ error: "Unable to save delivery review right now." }, { status: 503 });
  }
}
