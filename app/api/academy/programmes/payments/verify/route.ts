import { NextResponse } from "next/server";
import { getAcademyUser } from "@/lib/academy-auth";
import { prisma } from "@/lib/prisma";
import { processAcademyProgrammePayment } from "@/lib/academy-programme-payments";
import { COMPUTER_DIGITAL_PROGRAMME } from "@/lib/academy-programme-catalog";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to verify your Academy package payment." }, { status: 401 });

    let body: { reference?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });
    }
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    if (!reference) return NextResponse.json({ error: "Payment reference is required." }, { status: 400 });

    const saved = await prisma.academyProgrammePayment.findUnique({
      where: { providerReference: reference },
      include: { programmeEnrollment: true },
    });
    if (!saved) return NextResponse.json({ error: "Academy package payment reference was not found." }, { status: 404 });
    if (saved.userId !== user.id) return NextResponse.json({ error: "This payment belongs to another member." }, { status: 403 });
    if (saved.status === "COMPLETED") {
      return NextResponse.json({ status: true, alreadyProcessed: true, programmeId: saved.programmeEnrollment.programmeId, programmeEnrollmentId: saved.programmeEnrollmentId });
    }

    // Never activate a new paid entitlement before qualified academic approval.
    if (!COMPUTER_DIGITAL_PROGRAMME.checkoutEnabled) {
      return NextResponse.json({
        error: "Computer & Digital Skills package activation is paused pending qualified academic approval. No new package access has been activated.",
        academicApprovalStatus: "PENDING_REVIEW",
        packagePriceKsh: COMPUTER_DIGITAL_PROGRAMME.packagePriceKsh,
      }, { status: 409 });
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
      return NextResponse.json({ error: data.message || "Unable to verify the package payment." }, { status: 502 });
    }
    if (data.data.reference !== reference) return NextResponse.json({ error: "Paystack reference did not match." }, { status: 400 });

    const providerStatus = String(data.data.status ?? "").toLowerCase();
    if (providerStatus === "failed" || providerStatus === "abandoned") {
      await prisma.academyProgrammePayment.updateMany({
        where: { id: saved.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      return NextResponse.json({
        error: "This package payment was not completed. You may start a fresh attempt; no package access was activated.",
        paymentStatus: "FAILED",
      }, { status: 409 });
    }
    if (providerStatus !== "success") {
      return NextResponse.json({
        error: "The package payment is still processing. Do not pay again; retry verification shortly.",
        paymentStatus: "PENDING",
      }, { status: 409 });
    }

    const result = await processAcademyProgrammePayment({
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
      programmeId: result.programmeId,
      programmeEnrollmentId: result.programmeEnrollmentId,
      enrolmentStatus: result.enrollmentStatus,
      message: "Computer & Digital Skills package payment confirmed.",
    });
  } catch (error) {
    console.error("Academy programme payment verification error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to verify package payment." }, { status: 400 });
  }
}
