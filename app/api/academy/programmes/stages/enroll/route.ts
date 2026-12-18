import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { ACADEMY_COURSES } from "@/lib/academy-catalog";
import { buildAcademyPathwayCourses } from "@/lib/academy-pathways";
import { getAcademyCourseForLearning, isRetiredDuplicateAcademyCourse } from "@/lib/academy-catalog-policy";
import { COMPUTER_DIGITAL_PROGRAMME, COMPUTER_DIGITAL_TOPIC_IDS } from "@/lib/academy-programme-catalog";
import { COMPUTER_DIGITAL_STAGE_FEES_KSH, COMPUTER_DIGITAL_STAGE_KEYS } from "@/lib/academy-programme-stage-payment-guard.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to enrol." }, { status: 401 });
    let body: { stage?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Select a programme stage." }, { status: 400 });
    }
    const stage = typeof body.stage === "string" ? body.stage : "";
    if (!COMPUTER_DIGITAL_STAGE_KEYS.includes(stage as never)) {
      return NextResponse.json({ error: "Programme stage not found." }, { status: 404 });
    }

    // Master release switch remains closed until the full academic/payment release is approved.
    if (!COMPUTER_DIGITAL_PROGRAMME.checkoutEnabled) {
      return NextResponse.json({
        error: "Stage checkout remains closed pending academic approval and end-to-end release checks. No payment has been initiated.",
        academicApprovalStatus: "PENDING_REVIEW",
        stage,
        amountKsh: COMPUTER_DIGITAL_STAGE_FEES_KSH[stage as keyof typeof COMPUTER_DIGITAL_STAGE_FEES_KSH],
      }, { status: 409 });
    }

    const subjects = ACADEMY_COURSES
      .filter((course) => course.published && !course.isProgrammeStage &&
        COMPUTER_DIGITAL_TOPIC_IDS.includes(course.id as never) && !isRetiredDuplicateAcademyCourse(course.id))
      .map((course) => getAcademyCourseForLearning(course.id) ?? course);
    const stageCourses = buildAcademyPathwayCourses(subjects)
      .filter((course) => course.programmeLevel === (stage === "PhD" ? "Doctoral Research Preparation" : stage));
    if (stageCourses.length !== COMPUTER_DIGITAL_TOPIC_IDS.length) {
      return NextResponse.json({ error: "The approved programme topic mapping is incomplete. No payment has been initiated." }, { status: 409 });
    }

    // Every topic in the purchased stage must independently pass the academic release gate.
    const governance = await Promise.all(stageCourses.map(async (course) => {
      const stageKey = String(course.programmeLevel).toUpperCase().replace(/[^A-Z0-9]+/g, "_");
      const [signoff, references] = await Promise.all([
        prisma.academyAcademicSignoff.findFirst({
          where: { courseId: course.id, stageKey },
          orderBy: [{ signedAt: "desc" }, { createdAt: "desc" }],
          select: { decision: true },
        }),
        prisma.academyAcademicReference.count({
          where: { courseId: course.id, stageKey, verified: true },
        }),
      ]);
      return signoff?.decision === "APPROVED" && references >= 3;
    }));
    if (governance.some((approved) => !approved)) {
      return NextResponse.json({
        error: "One or more topics in this stage still require academic approval and three verified references. No payment has been initiated.",
        academicApprovalStatus: "IN_DEVELOPMENT",
      }, { status: 409 });
    }

    const amountKsh = COMPUTER_DIGITAL_STAGE_FEES_KSH[stage as keyof typeof COMPUTER_DIGITAL_STAGE_FEES_KSH];
    const existing = await prisma.academyProgrammeStageEnrollment.findUnique({
      where: { userId_programmeId_stage: { userId: user.id, programmeId: COMPUTER_DIGITAL_PROGRAMME.id, stage: stage as never } },
    });
    if (existing && ["ACTIVE", "COMPLETED"].includes(existing.status)) {
      return NextResponse.json({ status: true, alreadyEnrolled: true, stage, stageEnrollmentId: existing.id });
    }
    const enrollment = existing ?? await prisma.academyProgrammeStageEnrollment.create({
      data: {
        userId: user.id,
        programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
        stage: stage as never,
        mappingVersion: 2,
        status: "PENDING_PAYMENT",
      },
    });

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return NextResponse.json({ error: "Academy stage payments are not configured." }, { status: 503 });
    const reference = `CV-ACADEMY-STAGE-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const reservation = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "AcademyProgrammeStageEnrollment" WHERE "id" = ${enrollment.id} FOR UPDATE`;
      const pending = await tx.academyProgrammeStagePayment.findFirst({
        where: { stageEnrollmentId: enrollment.id, provider: "PAYSTACK", status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
      if (pending) return { pending, payment: null };
      const payment = await tx.academyProgrammeStagePayment.create({
        data: {
          userId: user.id,
          stageEnrollmentId: enrollment.id,
          amount: amountKsh,
          provider: "PAYSTACK",
          providerReference: reference,
          status: "PENDING",
        },
      });
      return { pending: null, payment };
    });
    if (reservation.pending || !reservation.payment) {
      return NextResponse.json({
        error: "A payment for this stage is already pending. Verify its reference before trying again.",
        reference: reservation.pending?.providerReference,
      }, { status: 409 });
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
    let response: Response;
    let data: { status?: boolean; message?: string; data?: { authorization_url?: string } };
    try {
      response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          amount: Math.round(amountKsh * 100),
          currency: "KES",
          reference,
          callback_url: `${siteUrl}/academy?programmeStagePayment=${encodeURIComponent(reference)}`,
          metadata: {
            purpose: "COREVIA_ACADEMY_PROGRAMME_STAGE",
            userId: user.id,
            programmeId: COMPUTER_DIGITAL_PROGRAMME.id,
            stageEnrollmentId: enrollment.id,
            stage,
            mappingVersion: 2,
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      const raw = await response.text();
      try { data = JSON.parse(raw); } catch {
        return NextResponse.json({ error: "Provider response is uncertain. Verify this reference before retrying.", reference }, { status: 502 });
      }
    } catch {
      return NextResponse.json({ error: "Payment initialization is uncertain. Do not pay again; verify this reference first.", reference }, { status: 502 });
    }
    if (!response.ok || !data.status || !data.data?.authorization_url) {
      await prisma.academyProgrammeStagePayment.updateMany({
        where: { id: reservation.payment.id, status: "PENDING" }, data: { status: "FAILED" },
      });
      return NextResponse.json({ error: data.message || "Unable to initialize stage payment." }, { status: 502 });
    }
    return NextResponse.json({ status: true, stage, amountKsh, reference, authorizationUrl: data.data.authorization_url });
  } catch (error) {
    console.error("Academy stage enrolment error:", error);
    return NextResponse.json({ error: "Unable to start stage enrolment safely." }, { status: 500 });
  }
}
