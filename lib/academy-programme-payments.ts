import { prisma } from "@/lib/prisma";
import { validateAcademyProgrammePayment } from "@/lib/academy-programme-payment-guard.mjs";
import { COMPUTER_DIGITAL_PROGRAMME } from "@/lib/academy-programme-catalog";

export async function processAcademyProgrammePayment(
  payment: {
    reference: string;
    amount: number;
    currency: string;
    status: string;
    paid_at?: string | null;
    metadata?: Record<string, unknown> | null;
  },
  expectedUserId?: string,
) {
  const reference = String(payment.reference ?? "").trim();
  if (!reference) throw new Error("Programme payment reference is missing.");

  const stored = await prisma.academyProgrammePayment.findUnique({
    where: { providerReference: reference },
    include: { programmeEnrollment: true },
  });
  if (!stored) throw new Error("Academy programme payment reference was not found.");
  validateAcademyProgrammePayment(payment, stored, expectedUserId);

  if (stored.programmeEnrollment.mappingVersion !== COMPUTER_DIGITAL_PROGRAMME.mappingVersion) {
    throw new Error("This package payment belongs to an outdated programme mapping.");
  }

  const paidAt = payment.paid_at && !Number.isNaN(Date.parse(payment.paid_at))
    ? new Date(payment.paid_at)
    : new Date();

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "AcademyProgrammePayment"
      WHERE "providerReference" = ${reference}
      FOR UPDATE
    `;
    if (locked.length !== 1) throw new Error("Programme payment could not be locked.");

    const current = await tx.academyProgrammePayment.findUnique({
      where: { providerReference: reference },
      include: { programmeEnrollment: true },
    });
    if (!current) throw new Error("Programme payment record disappeared.");
    validateAcademyProgrammePayment(payment, current, expectedUserId);

    if (current.status !== "COMPLETED") {
      await tx.academyProgrammePayment.update({
        where: { id: current.id },
        data: { status: "COMPLETED", verifiedAt: paidAt },
      });
      await tx.academyProgrammeEnrollment.update({
        where: { id: current.programmeEnrollmentId },
        data: {
          status: "ACTIVE",
          amountPaid: current.amount,
          activatedAt: paidAt,
        },
      });
    }

    const ledgerEntry = await tx.ledgerEntry.upsert({
      where: { reference: `ACADEMY-PROGRAMME-${reference}-COREVIA` },
      create: {
        ownerType: "COREVIA",
        amount: current.amount,
        type: "ACADEMY_PROGRAMME_PAYMENT",
        reference: `ACADEMY-PROGRAMME-${reference}-COREVIA`,
        description: `Verified Corevia Academy Computer & Digital Skills package revenue; Paystack reference ${reference}`,
      },
      update: {},
    });

    await tx.coreviaTillSettlement.upsert({
      where: { ledgerEntryId: ledgerEntry.id },
      create: {
        ledgerEntryId: ledgerEntry.id,
        amount: Number(current.amount),
        reference: `cvt-academy-programme-${reference}`,
      },
      update: {},
    });

    return {
      alreadyProcessed: current.status === "COMPLETED",
      programmeId: current.programmeEnrollment.programmeId,
      programmeEnrollmentId: current.programmeEnrollmentId,
      enrollmentStatus: "ACTIVE" as const,
    };
  });
}
