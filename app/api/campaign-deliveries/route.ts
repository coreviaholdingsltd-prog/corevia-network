import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

function safeEvidenceUrls(value: unknown): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 5) return null;
  const urls: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.length > 2048) return null;
    try {
      const parsed = new URL(item);
      if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) return null;
      urls.push(parsed.toString());
    } catch {
      return null;
    }
  }
  return [...new Set(urls)];
}

export async function GET(request: Request) {
  const user = await getAcademyUser();
  if (!user) return NextResponse.json({ error: "Please sign in to view your submissions." }, { status: 401 });

  const url = new URL(request.url);
  const proposalId = text(url.searchParams.get("proposalId"));
  try {
    const submissions = await prisma.campaignDeliverySubmission.findMany({
      where: { contributorId: user.id, ...(proposalId ? { proposalId } : {}) },
      orderBy: { submittedAt: "desc" },
      take: 50,
      select: {
        id: true, proposalId: true, title: true, description: true,
        evidenceUrls: true, status: true, submittedAt: true,
        reviewedAt: true, reviewNotes: true,
      },
    });
    return NextResponse.json({ submissions });
  } catch (error) {
    console.error("Campaign delivery submissions lookup failed:", error);
    return NextResponse.json({ error: "Your submissions are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getAcademyUser();
  if (!user) return NextResponse.json({ error: "Please sign in before submitting campaign work." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Submit a valid delivery record." }, { status: 400 });
  }

  const proposalId = text(body.proposalId);
  const title = text(body.title);
  const description = text(body.description);
  const evidenceUrls = safeEvidenceUrls(body.evidenceUrls);

  if (!proposalId || proposalId.length > 128) return NextResponse.json({ error: "A valid campaign reference is required." }, { status: 400 });
  if (title.length < 5 || title.length > 140) return NextResponse.json({ error: "Delivery title must be 5–140 characters." }, { status: 400 });
  if (description.length < 30 || description.length > 5000) return NextResponse.json({ error: "Describe the completed work in 30–5,000 characters." }, { status: 400 });
  if (!evidenceUrls) return NextResponse.json({ error: "Provide up to five valid HTTPS evidence links." }, { status: 400 });

  try {
    const submission = await prisma.$transaction(async (tx) => {
      const proposal = await tx.businessCampaignProposal.findUnique({
        where: { id: proposalId },
        select: {
          id: true,
          status: true,
          riskStatus: true,
          fundingPayments: {
            where: { status: "PAID", verifiedAt: { not: null }, currency: "KES" },
            select: { contributorBudgetKsh: true, totalAmountKsh: true, serviceFeeKsh: true },
            take: 2,
          },
        },
      });

      if (!proposal || proposal.status !== "APPROVED" || proposal.riskStatus !== "CLEAR") {
        throw new Error("CAMPAIGN_NOT_READY");
      }
      if (proposal.fundingPayments.length !== 1) throw new Error("FUNDING_NOT_RECONCILED");

      const payment = proposal.fundingPayments[0];
      const budget = Number(payment.contributorBudgetKsh);
      const fee = Number(payment.serviceFeeKsh);
      const total = Number(payment.totalAmountKsh);
      if (
        !Number.isFinite(budget) || budget <= 0 ||
        !Number.isFinite(fee) || fee < 0 ||
        !Number.isFinite(total) || Math.abs(total - (budget + fee)) > 0.01
      ) throw new Error("FUNDING_TOTALS_MISMATCH");

      const existing = await tx.campaignDeliverySubmission.findFirst({
        where: { proposalId, contributorId: user.id, status: { in: ["SUBMITTED", "ACCEPTED"] } },
        select: { id: true },
      });
      if (existing) throw new Error("ACTIVE_SUBMISSION_EXISTS");

      return tx.campaignDeliverySubmission.create({
        data: { proposalId, contributorId: user.id, title, description, evidenceUrls, status: "SUBMITTED" },
        select: { id: true, proposalId: true, title: true, status: true, submittedAt: true },
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      submitted: true,
      submission,
      message: "Delivery evidence received for review. Submission does not guarantee acceptance or payment.",
    }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "CAMPAIGN_NOT_READY") return NextResponse.json({ error: "This campaign is not approved for contributor delivery." }, { status: 409 });
    if (code === "FUNDING_NOT_RECONCILED" || code === "FUNDING_TOTALS_MISMATCH") return NextResponse.json({ error: "Verified campaign funding is not available or requires reconciliation. No delivery can be submitted yet." }, { status: 409 });
    if (code === "ACTIVE_SUBMISSION_EXISTS") return NextResponse.json({ error: "You already have an active delivery submission for this campaign." }, { status: 409 });
    console.error("Campaign delivery submission failed:", error);
    return NextResponse.json({ error: "Unable to record this delivery right now." }, { status: 503 });
  }
}
