import { prisma } from "@/lib/prisma";
import { validateAcademyProgrammeStagePayment } from "@/lib/academy-programme-stage-payment-guard.mjs";

export async function processAcademyProgrammeStagePayment(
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
  if (!reference) throw new Error("Programme stage payment reference is missing.");
  const stored = await prisma.academyProgrammeStagePayment.findUnique({
    where: { providerReference: reference },
    include: { stageEnrollment: true },
  });
  if (!stored) throw new Error("Programme stage payment reference was not found.");
  validateAcademyProgrammeStagePayment(payment, stored, expectedUserId);
  const paidAt = payment.paid_at && !Number.isNaN(Date.parse(payment.paid_at))
    ? new Date(payment.paid_at)
    : new Date();

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "AcademyProgrammeStagePayment"
      WHERE "providerReference" = ${reference}
      FOR UPDATE
    `;
    if (locked.length !== 1) throw new Error("Programme stage payment could not be locked.");
    const current = await tx.academyProgrammeStagePayment.findUnique({
      where: { providerReference: reference },
      include: { stageEnrollment: true },
    });
    if (!current) throw new Error("Programme stage payment record disappeared.");
    validateAcademyProgrammeStagePayment(payment, current, expectedUserId);

    if (current.status !== "COMPLETED") {
      await tx.academyProgrammeStagePayment.update({
        where: { id: current.id },
        data: { status: "COMPLETED", verifiedAt: paidAt },
      });
      await tx.academyProgrammeStageEnrollment.update({
        where: { id: current.stageEnrollmentId },
        data: { status: "ACTIVE", amountPaid: current.amount, activatedAt: paidAt },
      });
    }

    const ledger = await tx.ledgerEntry.upsert({
      where: { reference: `ACADEMY-STAGE-${reference}-COREVIA` },
      create: {
        ownerType: "COREVIA",
        amount: current.amount,
        type: "ACADEMY_PROGRAMME_PAYMENT",
        reference: `ACADEMY-STAGE-${reference}-COREVIA`,
        description: `Verified Corevia Academy ${current.stageEnrollment.stage} stage revenue; Paystack reference ${reference}`,
      },
      update: {},
    });
    await tx.coreviaTillSettlement.upsert({
      where: { ledgerEntryId: ledger.id },
      create: {
        ledgerEntryId: ledger.id,
        amount: Number(current.amount),
        reference: `cvt-academy-stage-${reference}`,
      },
      update: {},
    });

    return {
      alreadyProcessed: current.status === "COMPLETED",
      stage: current.stageEnrollment.stage,
      stageEnrollmentId: current.stageEnrollmentId,
    };
  });
}
