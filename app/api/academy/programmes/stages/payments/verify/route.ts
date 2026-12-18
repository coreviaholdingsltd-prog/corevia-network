import { NextResponse } from "next/server";
import { getAcademyUser } from "@/lib/academy-auth";
import { prisma } from "@/lib/prisma";
import { processAcademyProgrammeStagePayment } from "@/lib/academy-programme-stage-payments";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to verify your stage payment." }, { status: 401 });
    let body: { reference?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Invalid stage payment verification request." }, { status: 400 });
    }
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!reference) return NextResponse.json({ error: "Payment reference is required." }, { status: 400 });

    const saved = await prisma.academyProgrammeStagePayment.findUnique({
      where: { providerReference: reference },
      include: { stageEnrollment: true },
    });
    if (!saved) return NextResponse.json({ error: "Stage payment reference was not found." }, { status: 404 });
    if (saved.userId !== user.id) return NextResponse.json({ error: "This payment belongs to another member." }, { status: 403 });
    if (saved.status === "COMPLETED") {
      return NextResponse.json({
        status: true, alreadyProcessed: true,
        stage: saved.stageEnrollment.stage,
        stageEnrollmentId: saved.stageEnrollmentId,
      });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Paystack is not configured." }, { status: 503 });
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok || !data.status || !data.data) {
      return NextResponse.json({ error: data.message || "Unable to verify the stage payment." }, { status: 502 });
    }
    if (data.data.reference !== reference) return NextResponse.json({ error: "Paystack reference did not match." }, { status: 400 });
    const providerStatus = String(data.data.status ?? "").toLowerCase();
    if (providerStatus === "failed" || providerStatus === "abandoned") {
      await prisma.academyProgrammeStagePayment.updateMany({
        where: { id: saved.id, status: "PENDING" }, data: { status: "FAILED" },
      });
      return NextResponse.json({ error: "Stage payment failed; no stage access was activated.", paymentStatus: "FAILED" }, { status: 409 });
    }
    if (providerStatus !== "success") {
      return NextResponse.json({ error: "Stage payment is still processing. Do not pay again; retry verification shortly.", paymentStatus: "PENDING" }, { status: 409 });
    }

    const result = await processAcademyProgrammeStagePayment({
      reference: String(data.data.reference),
      amount: Number(data.data.amount),
      currency: String(data.data.currency),
      status: String(data.data.status),
      paid_at: data.data.paid_at ?? null,
      metadata: data.data.metadata ?? null,
    }, user.id);
    return NextResponse.json({
      status: true,
      alreadyProcessed: result.alreadyProcessed,
      stage: result.stage,
      stageEnrollmentId: result.stageEnrollmentId,
      message: "Academy stage payment confirmed. Learning records will unlock only where progression requirements are met.",
    });
  } catch (error) {
    console.error("Academy stage payment verification error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to verify stage payment." }, { status: 400 });
  }
}
