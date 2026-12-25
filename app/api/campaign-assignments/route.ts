import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAcademyUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (user.membershipStatus !== "ACTIVE") {
    return NextResponse.json({ error: "An active Corevia membership is required to view work offers." }, { status: 403 });
  }

  try {
    const assignments = await prisma.campaignContributorAssignment.findMany({
      where: { contributorId: user.id },
      orderBy: [{ status: "asc" }, { offeredAt: "desc" }],
      take: 50,
      select: {
        id: true, amountKsh: true, currency: true, status: true,
        matchScore: true, matchReasons: true, offeredAt: true,
        respondedAt: true, expiresAt: true,
        proposal: {
          select: {
            id: true, businessName: true, objective: true,
            deliverables: true, preferredDates: true,
          },
        },
      },
    });
    return NextResponse.json({ assignments });
  } catch (error) {
    console.error("Campaign assignment list failed:", error);
    return NextResponse.json({ error: "Work offers are temporarily unavailable." }, { status: 503 });
  }
}
