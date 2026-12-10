-- Add a dedicated, idempotent Paystack wallet-deposit record.
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'WALLET_DEPOSIT';

CREATE TABLE "WalletDeposit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'PAYSTACK',
    "providerReference" TEXT NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "allocationReference" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WalletDeposit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WalletDeposit_providerReference_key" ON "WalletDeposit"("providerReference");
CREATE UNIQUE INDEX "WalletDeposit_allocationReference_key" ON "WalletDeposit"("allocationReference");
CREATE INDEX "WalletDeposit_userId_createdAt_idx" ON "WalletDeposit"("userId", "createdAt");
CREATE INDEX "WalletDeposit_status_createdAt_idx" ON "WalletDeposit"("status", "createdAt");

ALTER TABLE "WalletDeposit"
ADD CONSTRAINT "WalletDeposit_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
