import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { isCampaignWriteConflict } from "@/lib/corevia-campaign-write-conflict.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";

function validEvidence(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) return null;
  const urls: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length > 2048) return null;
    try {
      const url = new URL(item.trim());
      if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
      urls.push(url.toString());
    } catch { return null; }
  }
  if (new Set(urls).size !== urls.length) return null;
  return urls;
}

/** Contributor delivery intake only. Evidence is never auto-approved and no payout is triggered. */
export async function POST(request: Request) {
  const user = await getAcademyUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (user.membershipStatus !== "ACTIVE") {
    return NextResponse.json({ error: "An active Corevia membership is required to submit campaign work." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid delivery submission." }, { status: 400 }); }

  const assignmentId = clean(body.assignmentId);
  const title = clean(body.title);
  const description = clean(body.description);
  const evidenceUrls = validEvidence(body.evidenceUrls);
  if (!assignmentId || title.length < 4 || title.length > 120 ||
      description.length < 30 || description.length > 5000 || !evidenceUrls) {
    return NextResponse.json({
      error: "Provide an accepted assignment, a 4–120 character title, a 30–5,000 character delivery summary, and 1–8 unique HTTPS evidence links.",
    }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.campaignContributorAssignment.findFirst({
        where: { id: assignmentId, contributorId: user.id, status: "ACCEPTED", currency: "KES" },
        select: {
          id: true, proposalId: true, amountKsh: true,
          proposal: {
            select: {
              id: true, status: true, riskStatus: true,
              fundingPayments: {
                where: { status: "PAID", verifiedAt: { not: null }, currency: "KES" },
                select: { id: true, contributorBudgetKsh: true, totalAmountKsh: true, serviceFeeKsh: true },
                take: 2,
              },
            },
          },
        },
      });
      if (!assignment) return { error: "Accepted assignment not found. Only the assigned contributor can submit delivery.", status: 404 };
      const payments = assignment.proposal.fundingPayments;
      if (assignment.proposal.status !== "APPROVED" || assignment.proposal.riskStatus !== "CLEAR" ||
          payments.length !== 1 ||
          Math.round(Number(payments[0].contributorBudgetKsh) * 100) !== Math.round(Number(assignment.amountKsh) * 100) ||
          Math.round(Number(payments[0].totalAmountKsh) * 100) !== Math.round((Number(payments[0].contributorBudgetKsh) + Number(payments[0].serviceFeeKsh)) * 100)) {
        return { error: "Campaign eligibility or verified funding has changed. Submission is paused for review.", status: 409 };
      }
      const existing = await tx.campaignDeliverySubmission.findFirst({
        where: { assignmentId: assignment.id, status: { in: ["SUBMITTED", "UNDER_REVIEW"] } },
        select: { id: true },
      });
      if (existing) return { error: "A delivery submission is already awaiting review for this assignment.", status: 409 };

      const submission = await tx.campaignDeliverySubmission.create({
        data: {
          proposalId: assignment.proposalId,
          contributorId: user.id,
          assignmentId: assignment.id,
          title,
          description,
          evidenceUrls,
          status: "SUBMITTED",
        },
        select: { id: true, status: true, submittedAt: true },
      });
      return { submission };
    }, { isolationLevel: "Serializable", maxWait: 10000, timeout: 15000 });

    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({
      submission: result.submission,
      message: "Delivery evidence received and queued for independent review. Submission does not approve work or release payment.",
    }, { status: 201 });
  } catch (error) {
    if (isCampaignWriteConflict(error)) {
      return NextResponse.json({ error: "Another update was saved at the same time. Refresh the assignment before trying again." }, { status: 409 });
    }
    console.error("Corevia campaign delivery submission failed:", error);
    return NextResponse.json({ error: "Unable to save delivery evidence right now." }, { status: 503 });
  }
}
