import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { isCampaignWriteConflict } from "@/lib/corevia-campaign-write-conflict.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

export async function POST(request: Request) {
  const user = await getAcademyUser();
  if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  if (user.membershipStatus !== "ACTIVE") {
    return NextResponse.json({ error: "An active Corevia membership is required to respond to work offers." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid assignment response." }, { status: 400 }); }

  const assignmentId = text(body.assignmentId);
  const action = text(body.action).toUpperCase();
  if (!assignmentId || !["ACCEPT", "DECLINE"].includes(action)) {
    return NextResponse.json({ error: "Choose a valid offer and response." }, { status: 400 });
  }

  try {
    const now = new Date();
    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.campaignContributorAssignment.findFirst({
        where: { id: assignmentId, contributorId: user.id },
        select: { id: true, status: true, expiresAt: true, proposal: { select: { status: true, riskStatus: true } } },
      });
      if (!assignment) return { error: "Offer not found.", statusCode: 404 };
      if (assignment.status !== "OFFERED") return { error: "This offer has already been answered or closed.", statusCode: 409 };
      if (assignment.expiresAt && assignment.expiresAt <= now) {
        await tx.campaignContributorAssignment.updateMany({
          where: { id: assignment.id, contributorId: user.id, status: "OFFERED" },
          data: { status: "EXPIRED", respondedAt: now },
        });
        return { error: "This offer has expired.", statusCode: 410 };
      }
      if (assignment.proposal.status !== "APPROVED" || assignment.proposal.riskStatus !== "CLEAR") {
        return { error: "This campaign is no longer eligible. The offer remains on hold.", statusCode: 409 };
      }
      const assignmentStatus = action === "ACCEPT" ? "ACCEPTED" : "DECLINED";
      const updated = await tx.campaignContributorAssignment.updateMany({
        where: { id: assignment.id, contributorId: user.id, status: "OFFERED" },
        data: { status: assignmentStatus, respondedAt: now },
      });
      if (updated.count !== 1) return { error: "The offer was updated elsewhere. Refresh your offers.", statusCode: 409 };
      return { ok: true as const, assignmentStatus };
    }, { isolationLevel: "Serializable", maxWait: 10000, timeout: 15000 });

    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.statusCode });
    return NextResponse.json({ assignment: result.assignmentStatus, message: action === "ACCEPT" ? "You accepted the assignment. Before starting, confirm the delivery scope and deadline with the client; the offer expiry only limits how long you have to accept." : "You declined the offer. The system can match another eligible contributor." });
  } catch (error) {
    if (isCampaignWriteConflict(error)) {
      return NextResponse.json({ error: "This offer changed while you were responding. Refresh your offers before trying again." }, { status: 409 });
    }
    console.error("Campaign assignment response failed:", error);
    return NextResponse.json({ error: "Unable to save your response right now." }, { status: 503 });
  }
}
