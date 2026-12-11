export function validateWalletDepositPayment(payment, expectedUserId) {
  const reference = String(payment?.reference ?? "").trim();
  if (!/^CV-DEP-[A-Za-z0-9-]{8,80}$/.test(reference)) {
    throw new Error("A valid wallet-deposit reference is required.");
  }
  if (payment?.status !== "success") throw new Error("Wallet deposit is not successful.");
  if (String(payment?.currency ?? "").toUpperCase() !== "KES") {
    throw new Error("Wallet deposit must be in KES.");
  }
  const amount = Number(payment?.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Wallet deposit amount is invalid.");
  }
  if (payment?.metadata?.purpose !== "COREVIA_WALLET_DEPOSIT") {
    throw new Error("Payment is not marked as a Corevia wallet deposit.");
  }
  const metadataUserId = typeof payment.metadata?.userId === "string"
    ? payment.metadata.userId : "";
  if (!metadataUserId || (expectedUserId && metadataUserId !== expectedUserId)) {
    throw new Error("Wallet deposit member metadata does not match.");
  }
  return { reference, metadataUserId, amount };
}
