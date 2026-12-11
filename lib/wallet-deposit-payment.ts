import { prisma } from "@/lib/prisma";

type WalletDepositPayment = {
  reference?: string;
  amount?: number;
  currency?: string;
  status?: string;
  paid_at?: string | null;
  metadata?: Record<string, unknown> | null;
};

export async function processWalletDepositPayment(
  payment: WalletDepositPayment,
  expectedUserId?: string,
) {
  const reference = String(payment.reference ?? "").trim();
  if (!/^CV-DEP-[A-Za-z0-9-]{8,80}$/.test(reference)) {
    throw new Error("A valid wallet-deposit reference is required.");
  }
  if (payment.status !== "success") throw new Error("Wallet deposit is not successful.");
  if (String(payment.currency ?? "").toUpperCase() !== "KES") {
    throw new Error("Wallet deposit must be in KES.");
  }
  if (!Number.isSafeInteger(Number(payment.amount)) || Number(payment.amount) <= 0) {
    throw new Error("Wallet deposit amount is invalid.");
  }
  if (payment.metadata?.purpose !== "COREVIA_WALLET_DEPOSIT") {
    throw new Error("Payment is not marked as a Corevia wallet deposit.");
  }

  const metadataUserId = typeof payment.metadata?.userId === "string"
    ? payment.metadata.userId : "";
  if (!metadataUserId || (expectedUserId && metadataUserId !== expectedUserId)) {
    throw new Error("Wallet deposit member metadata does not match.");
  }

  const deposit = await prisma.walletDeposit.findUnique({
    where: { providerReference: reference },
    select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
  });
  if (!deposit) throw new Error("No initialized wallet deposit was found for this reference.");
  if (deposit.userId !== metadataUserId || (expectedUserId && deposit.userId !== expectedUserId)) {
    throw new Error("Wallet deposit belongs to another member.");
  }
  if (Math.round(Number(deposit.amount) * 100) !== Number(payment.amount)) {
    throw new Error("Wallet deposit amount does not match the initialized deposit.");
  }
  if (deposit.status === "COMPLETED" && deposit.allocationReference) {
    return { alreadyProcessed: true, userId: deposit.userId, reference, amount: Number(deposit.amount) };
  }

  const paidAt = payment.paid_at ? new Date(payment.paid_at) : new Date();
  if (Number.isNaN(paidAt.getTime())) throw new Error("Wallet deposit payment date is invalid.");

  const allocationReference = `WALLET-DEPOSIT-${reference}`;
  const processed = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "WalletDeposit" WHERE "providerReference" = ${reference} FOR UPDATE
    `;
    if (locked.length !== 1) throw new Error("DEPOSIT_LOCK_FAILED");

    const current = await tx.walletDeposit.findUnique({
      where: { providerReference: reference },
      select: { id: true, userId: true, amount: true, status: true, allocationReference: true },
    });
    if (!current || current.userId !== metadataUserId ||
        (expectedUserId && current.userId !== expectedUserId)) {
      throw new Error("DEPOSIT_NOT_FOUND");
    }
    if (current.status === "COMPLETED" && current.allocationReference) {
      return { alreadyProcessed: true, amount: Number(current.amount) };
    }
    if (current.status !== "PENDING" || current.allocationReference) {
      throw new Error("DEPOSIT_NOT_PENDING");
    }
    if (Math.round(Number(current.amount) * 100) !== Number(payment.amount)) {
      throw new Error("DEPOSIT_AMOUNT_CHANGED");
    }

    await tx.walletDeposit.update({
      where: { id: current.id },
      data: { status: "COMPLETED", verifiedAt: paidAt, allocationReference },
    });
    await tx.wallet.upsert({
      where: { userId: current.userId },
      create: { userId: current.userId, balance: current.amount },
      update: { balance: { increment: current.amount } },
    });
    await tx.walletTransaction.create({
      data: {
        userId: current.userId,
        type: "WALLET_DEPOSIT",
        status: "COMPLETED",
        amount: current.amount,
        reference: `${allocationReference}-WALLET`,
        description: `Verified Paystack wallet deposit ${reference}`,
        completedAt: paidAt,
      },
    });
    await tx.ledgerEntry.create({
      data: {
        ownerType: "MEMBER",
        userId: current.userId,
        amount: current.amount,
        type: "WALLET_DEPOSIT",
        reference: `${allocationReference}-MEMBER`,
        description: `Verified Paystack funds credited to member wallet: ${reference}`,
      },
    });
    return { alreadyProcessed: false, amount: Number(current.amount) };
  }, { maxWait: 30000, timeout: 60000 });

  return { ...processed, userId: deposit.userId, reference };
}
