import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sessionCookieName, verifySession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const session = verifySession(cookieStore.get(sessionCookieName)?.value);
  if (!session) return NextResponse.json({ error: "Please sign in to view your campaigns." }, { status: 401 });

  try {
    const proposals = await prisma.businessCampaignProposal.findMany({
      where: { ownerUserId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true, businessName: true, status: true, riskStatus: true,
        budgetKsh: true, serviceFeeKsh: true, totalAmountKsh: true, createdAt: true,
        fundingPayments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { status: true, providerReference: true, paidAt: true, verifiedAt: true },
        },
      },
    });
    return NextResponse.json({ proposals });
  } catch (error) {
    console.error("Member campaign list failed:", error);
    return NextResponse.json({ error: "Your campaign list is temporarily unavailable." }, { status: 503 });
  }
}
