import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sessionCookieName, verifySession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getCampaignAdmin } from "@/lib/campaign-admin-auth";
import { screenTrustSubmission } from "@/lib/corevia-trust-screening";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const MAX_BUDGET_KSH = 100_000_000;
const SERVICE_TIERS = { STARTER: 10, PREMIUM: 15, ENTERPRISE: 20 } as const;
type ServiceTier = keyof typeof SERVICE_TIERS;
const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export async function POST(request: Request) {
  try {
    let body: Record<string, unknown>;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: "Please submit a valid campaign brief." }, { status: 400 }); }

    // Quiet honeypot for basic automated spam; do not reveal its purpose.
    if (text(body.website)) return NextResponse.json({ submitted: true });

    const businessName = text(body.businessName);
    const contactName = text(body.contactName);
    const contactEmail = text(body.contactEmail).toLowerCase();
    const contactPhone = text(body.contactPhone);
    const objective = text(body.objective);
    const audienceLocation = text(body.audienceLocation);
    const deliverables = text(body.deliverables);
    const preferredDates = text(body.preferredDates);
    const successMetrics = text(body.successMetrics);
    const budgetKsh = Number(body.budgetKsh);
    const serviceTier = text(body.serviceTier).toUpperCase() as ServiceTier;

    if (businessName.length < 2 || businessName.length > 140) return NextResponse.json({ error: "Business name must be 2–140 characters." }, { status: 400 });
    if (contactName.length < 2 || contactName.length > 120) return NextResponse.json({ error: "Contact name must be 2–120 characters." }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) || contactEmail.length > 254) return NextResponse.json({ error: "Enter a valid contact email." }, { status: 400 });
    if (contactPhone.length > 40) return NextResponse.json({ error: "Phone number is too long." }, { status: 400 });
    if (objective.length < 20 || objective.length > 3000) return NextResponse.json({ error: "Explain the campaign objective in 20–3,000 characters." }, { status: 400 });
    if (audienceLocation.length < 2 || audienceLocation.length > 500) return NextResponse.json({ error: "Describe the target audience or location." }, { status: 400 });
    if (deliverables.length < 10 || deliverables.length > 3000) return NextResponse.json({ error: "Describe the expected deliverables in 10–3,000 characters." }, { status: 400 });
    if (!Number.isFinite(budgetKsh) || budgetKsh < 1 || budgetKsh > MAX_BUDGET_KSH || !/^\d+(\.\d{1,2})?$/.test(String(body.budgetKsh).trim())) return NextResponse.json({ error: "Enter a campaign budget between KES 1 and KES 100,000,000." }, { status: 400 });
    if (!Object.prototype.hasOwnProperty.call(SERVICE_TIERS, serviceTier)) return NextResponse.json({ error: "Choose a valid Corevia service package." }, { status: 400 });
    const serviceFeePercent = SERVICE_TIERS[serviceTier];
    // The submitted budget is the gross amount the client pays into Corevia's Till.
    // The company fee is carved out of cleared funds; contributors receive the remainder.
    const totalAmountKsh = money(budgetKsh);
    const serviceFeeKsh = money(totalAmountKsh * serviceFeePercent / 100);
    const contributorBudgetKsh = money(totalAmountKsh - serviceFeeKsh);
    if (preferredDates.length > 240) return NextResponse.json({ error: "Preferred dates must be 240 characters or fewer." }, { status: 400 });
    if (successMetrics.length < 10 || successMetrics.length > 2000) return NextResponse.json({ error: "Describe how success will be measured." }, { status: 400 });

    // Attach a proposal to the signed-in member only when the submitted
    // contact email matches that account. Anonymous proposal intake remains
    // available, but only account-linked proposals can later enter checkout.
    const cookieStore = await cookies();
    const session = verifySession(cookieStore.get(sessionCookieName)?.value);
    let ownerUserId: string | null = null;
    if (session) {
      const account = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true },
      });
      if (account && account.email.toLowerCase() === contactEmail) {
        ownerUserId = account.id;
      }
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const contactMatches = await prisma.businessCampaignProposal.count({
      where: {
        createdAt: { gte: since },
        OR: [
          { contactEmail },
          ...(contactPhone ? [{ contactPhone }] : []),
        ],
      },
    });
    const screening = screenTrustSubmission({
      businessName, contactName, contactEmail, contactPhone,
      objective, deliverables, successMetrics,
      recentSubmissionsFromContact: contactMatches,
    });

    const proposal = await prisma.businessCampaignProposal.create({
      data: {
        ownerUserId,
        businessName, contactName, contactEmail,
        contactPhone: contactPhone || null,
        objective, audienceLocation, deliverables,
        budgetKsh, serviceTier, serviceFeePercent, serviceFeeKsh, totalAmountKsh,
        preferredDates: preferredDates || null, successMetrics,
        riskStatus: screening.status,
        riskScore: screening.score,
        riskSignals: screening.signals,
        riskCheckedAt: new Date(),
      },
      select: { id: true, createdAt: true, riskStatus: true },
    });
    return NextResponse.json({
      submitted: true,
      reference: proposal.id,
      createdAt: proposal.createdAt,
      screening: proposal.riskStatus,
      pricing: { serviceTier, serviceFeePercent, grossCampaignAmountKsh: totalAmountKsh, contributorBudgetKsh, serviceFeeKsh, totalAmountKsh, currency: "KES" },
      message: "Your proposal has been received. Automated screening is not identity or business-registration verification; no campaign is public or funded at this stage.",
    }, { status: 201 });
  } catch (error) {
    console.error("Business campaign proposal submission failed:", error);
    return NextResponse.json({ error: "We could not save your proposal right now. Please try again or email coreviaholdingsltd@gmail.com." }, { status: 503 });
  }
}

export async function GET() {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });
  try {
    const proposals = await prisma.businessCampaignProposal.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ proposals });
  } catch (error) {
    console.error("Campaign desk list failed:", error);
    return NextResponse.json({ error: "Campaign proposals are temporarily unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid campaign update." }, { status: 400 }); }

  const id = text(body.id);
  const status = text(body.status);
  const adminNotes = text(body.adminNotes);
  const allowedStatuses = new Set(["SUBMITTED", "UNDER_REVIEW", "APPROVED", "DECLINED"]);
  if (!id || !allowedStatuses.has(status)) return NextResponse.json({ error: "Choose a valid proposal and review status." }, { status: 400 });
  if (adminNotes.length > 4000) return NextResponse.json({ error: "Review notes must be 4,000 characters or fewer." }, { status: 400 });

  try {
    const current = await prisma.businessCampaignProposal.findUnique({
      where: { id }, select: { riskStatus: true },
    });
    if (!current) return NextResponse.json({ error: "Campaign proposal not found." }, { status: 404 });
    if (status === "APPROVED" && current.riskStatus !== "CLEAR") {
      return NextResponse.json({ error: "This proposal has not cleared automated content-risk screening. Resolve its risk flags before approval." }, { status: 409 });
    }
    const proposal = await prisma.businessCampaignProposal.update({
      where: { id },
      data: {
        status,
        adminNotes: adminNotes || null,
        reviewedBy: access.user.email,
        reviewedAt: new Date(),
      },
      select: { id: true, status: true, adminNotes: true, reviewedAt: true, riskStatus: true },
    });
    return NextResponse.json({ proposal, message: "Review status saved. Content-risk clearance is not proof of identity, registration, funding, or payout eligibility." });
  } catch (error) {
    console.error("Campaign proposal review update failed:", error);
    return NextResponse.json({ error: "Unable to update this proposal. It may no longer exist." }, { status: 404 });
  }
}
