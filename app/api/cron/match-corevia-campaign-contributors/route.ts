import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rankCampaignContributors } from "@/lib/corevia-campaign-matching.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const money = (value: unknown) => Math.round(Number(value) * 100) / 100;

/**
 * Automatically offers funded, cleared campaign work to the best eligible
 * member match. It never approves a campaign, creates a payout, or transfers money.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (process.env.COREVIA_CAMPAIGN_MATCHING_ENABLED !== "true") {
    return NextResponse.json({ enabled: false, message: "Automated campaign matching is safely disabled pending rollout verification." });
  }

  try {
    const proposals = await prisma.businessCampaignProposal.findMany({
      where: { status: "APPROVED", riskStatus: "CLEAR" },
      orderBy: { createdAt: "asc" },
      take: 20,
      select: {
        id: true, objective: true, deliverables: true,
        budgetKsh: true, serviceFeeKsh: true, totalAmountKsh: true,
        fundingPayments: {
          where: { status: "PAID", verifiedAt: { not: null }, currency: "KES" },
          orderBy: { verifiedAt: "desc" },
          take: 2,
          select: { id: true, proposalId: true, totalAmountKsh: true, contributorBudgetKsh: true, serviceFeeKsh: true, currency: true, status: true, verifiedAt: true },
        },
      },
    });

    let offered = 0;
    let skipped = 0;
    const outcomes: Array<{ proposalId: string; outcome: string; contributorId?: string }> = [];

    for (const proposal of proposals) {
      const payment = proposal.fundingPayments.length === 1 ? proposal.fundingPayments[0] : null;
      if (!payment ||
          payment.proposalId !== proposal.id ||
          money(payment.totalAmountKsh) !== money(proposal.totalAmountKsh) ||
          money(proposal.totalAmountKsh) !== money(proposal.budgetKsh) ||
          money(payment.serviceFeeKsh) !== money(proposal.serviceFeeKsh) ||
          money(Number(payment.totalAmountKsh)) !== money(Number(payment.contributorBudgetKsh) + Number(payment.serviceFeeKsh)) ||
          money(payment.contributorBudgetKsh) !== money(Number(payment.totalAmountKsh) - Number(payment.serviceFeeKsh))) {
        skipped++;
        outcomes.push({ proposalId: proposal.id, outcome: "funding_not_uniquely_reconciled" });
        continue;
      }

      const result = await prisma.$transaction(async (tx) => {
        const lock = await tx.$queryRaw<Array<{ locked: boolean }>>`
          SELECT pg_try_advisory_xact_lock(hashtext(${"corevia-rise-assignment:" + proposal.id})) AS locked
        `;
        if (!lock[0]?.locked) return { outcome: "another_matcher_running" as const };

        await tx.campaignContributorAssignment.updateMany({
          where: { proposalId: proposal.id, status: "OFFERED", expiresAt: { lte: new Date() } },
          data: { status: "EXPIRED", respondedAt: new Date() },
        });

        const active = await tx.campaignContributorAssignment.findFirst({
          where: { proposalId: proposal.id, status: { in: ["OFFERED", "ACCEPTED"] } },
          select: { id: true },
        });
        if (active) return { outcome: "assignment_already_active" as const };

        const candidates = await tx.user.findMany({
          where: {
            membershipStatus: "ACTIVE",
            memberProfile: { is: { isPublic: true } },
            campaignAssignments: { none: { proposalId: proposal.id } },
          },
          select: {
            id: true, membershipStatus: true,
            memberProfile: { select: { skills: true } },
          },
          take: 500,
        });
        const ranked = rankCampaignContributors({
          objective: proposal.objective,
          deliverables: proposal.deliverables,
          contributors: candidates as Array<{ id: string; membershipStatus: string; memberProfile: { skills: string } | null }>,
          limit: 1,
        });
        const best = ranked[0];
        if (!best) return { outcome: "no_eligible_skill_match" as const };

        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
        const assignment = await tx.campaignContributorAssignment.create({
          data: {
            proposalId: proposal.id,
            contributorId: best.contributorId,
            amountKsh: payment.contributorBudgetKsh,
            currency: "KES",
            status: "OFFERED",
            matchScore: best.score,
            matchReasons: best.reasons,
            expiresAt,
          },
          select: { id: true, contributorId: true },
        });
        return { outcome: "offer_created" as const, contributorId: assignment.contributorId };
      }, { isolationLevel: "Serializable", maxWait: 10000, timeout: 20000 });

      if (result.outcome === "offer_created") offered++;
      else skipped++;
      outcomes.push({ proposalId: proposal.id, ...result });
    }

    return NextResponse.json({ enabled: true, scanned: proposals.length, offered, skipped, outcomes });
  } catch (error) {
    console.error("Corevia Rise automatic campaign matching failed:", error);
    return NextResponse.json({ error: "Automated matching could not complete. No payment or payout was initiated." }, { status: 503 });
  }
}
