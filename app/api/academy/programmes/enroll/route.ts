import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { COMPUTER_DIGITAL_PROGRAMME } from "@/lib/academy-programme-catalog";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to enrol." }, { status: 401 });

    let body: { programmeId?: unknown } = {};
    try { body = await request.json(); } catch { /* Use the canonical programme ID. */ }
    if (body.programmeId !== undefined && body.programmeId !== COMPUTER_DIGITAL_PROGRAMME.id) {
      return NextResponse.json({ error: "Programme not found." }, { status: 404 });
    }

    // Server-side release gate; a hidden browser button is not sufficient.
    if (!COMPUTER_DIGITAL_PROGRAMME.checkoutEnabled) {
      return NextResponse.json({
        error: "Paid enrolment for Computer & Digital Skills remains closed pending qualified academic approval. No payment has been initiated.",
        academicApprovalStatus: "PENDING_REVIEW",
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
        entryPriceKsh: COMPUTER_DIGITAL_PROGRAMME.entryPriceKsh,
      }, { status: 409 });
    }

    const existing = await prisma.academyProgrammeEnrollment.findUnique({
      where: { userId_programmeId: { userId: user.id, programmeId: COMPUTER_DIGITAL_PROGRAMME.id } },
    });
    if (existing?.status === "ACTIVE" || existing?.status === "COMPLETED") {
      return NextResponse.json({ status: true, alreadyEnrolled: true, programmeEnrollmentId: existing.id });
    }
    if (existing && existing.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion) {
      return NextResponse.json({ error: "Your existing package record requires support review before a new payment." }, { status: 409 });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Academy package payments are not configured." }, { status: 503 });

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
    const programmeEnrollment = existing ?? await prisma.academyProgrammeEnrollment.upsert({
      where: { userId_programmeId: { userId: user.id, programmeId: COMPUTER_DIGITAL_PROGRAMME.id } },
      create: {
        userId: user.id,
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
        mappingVersion: COMPUTER_DIGITAL_PROGRAMME.mappingVersion,
        status: "PENDING_PAYMENT",
        amountPaid: 0,
      },
      update: {},
    });

    const candidateReference = \`CV-ACADEMY-PROGRAMME-\${Date.now()}-\${crypto.randomBytes(4).toString("hex").toUpperCase()}\`;
    const reservation = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>\`
        SELECT "id" FROM "AcademyProgrammeEnrollment" WHERE "id" = \${programmeEnrollment.id} FOR UPDATE
      \`;
      const pending = await tx.academyProgrammePayment.findFirst({
        where: { programmeEnrollmentId: programmeEnrollment.id, provider: "PAYSTACK", status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
      if (pending) return { pending, payment: null };
      const payment = await tx.academyProgrammePayment.create({
        data: {
          userId: user.id,
          programmeEnrollmentId: programmeEnrollment.id,
          amount: COMPUTER_DIGITAL_PROGRAMME.entryPriceKsh,
          provider: "PAYSTACK",
          providerReference: candidateReference,
          status: "PENDING",
        },
      });
      return { pending: null, payment };
    });

    if (reservation.pending || !reservation.payment) {
      return NextResponse.json({
        error: "A package payment is already pending. Verify the existing reference before attempting another payment.",
        reference: reservation.pending?.providerReference,
      }, { status: 409 });
    }

    const reference = reservation.payment.providerReference;
    let response: Response;
    let data: { status?: boolean; message?: string; data?: { authorization_url?: string } };
    try {
      response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: \`Bearer \${secretKey}\`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          amount: Math.round(COMPUTER_DIGITAL_PROGRAMME.entryPriceKsh * 100),
          currency: "KES",
          reference,
          callback_url: \`\${siteUrl}/academy?programmePayment=\${encodeURIComponent(reference)}\`,
          metadata: {
            purpose: "COREVIA_ACADEMY_PROGRAMME",
            userId: user.id,
            programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
            programmeEnrollmentId: programmeEnrollment.id,
            mappingVersion: COMPUTER_DIGITAL_PROGRAMME.mappingVersion,
            programmeTitle: COMPUTER_DIGITAL_PROGRAMME.title,
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      const raw = await response.text();
      try { data = JSON.parse(raw); } catch {
        // The provider may have accepted the request; keep the reference pending.
        return NextResponse.json({ error: "The provider response is being reconciled. Verify this reference before retrying.", reference }, { status: 502 });
      }
    } catch {
      // A network timeout is ambiguous; retain the pending reference.
      return NextResponse.json({ error: "Payment initialization could not be confirmed. Do not pay again; verify this reference first.", reference }, { status: 502 });
    }

    if (!response.ok || !data.status || !data.data?.authorization_url) {
      await prisma.academyProgrammePayment.updateMany({
        where: { id: reservation.payment.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ error: data.message || "Unable to initialize package payment." }, { status: 502 });
    }

    return NextResponse.json({
      status: true,
      programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
      programmeEnrollmentId: programmeEnrollment.id,
      reference,
      authorizationUrl: data.data.authorization_url,
      amountKsh: COMPUTER_DIGITAL_PROGRAMME.entryPriceKsh,
    });
  } catch (error) {
    console.error("Academy programme enrolment error:", error);
    return NextResponse.json({ error: "Unable to start package enrolment. Please retry safely." }, { status: 500 });
  }
}
