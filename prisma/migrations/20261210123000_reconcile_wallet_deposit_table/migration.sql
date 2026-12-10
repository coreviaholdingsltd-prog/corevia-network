-- Reconcile the wallet-deposit table if the original migration was recorded
-- as applied but the table is absent from the active Production database.
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'WALLET_DEPOSIT';

CREATE TABLE IF NOT EXISTS "WalletDeposit" (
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

CREATE UNIQUE INDEX IF NOT EXISTS "WalletDeposit_providerReference_key"
    ON "WalletDeposit"("providerReference");
CREATE UNIQUE INDEX IF NOT EXISTS "WalletDeposit_allocationReference_key"
    ON "WalletDeposit"("allocationReference");
CREATE INDEX IF NOT EXISTS "WalletDeposit_userId_createdAt_idx"
    ON "WalletDeposit"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "WalletDeposit_status_createdAt_idx"
    ON "WalletDeposit"("status", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'WalletDeposit_userId_fkey'
          AND conrelid = '"WalletDeposit"'::regclass
    ) THEN
        ALTER TABLE "WalletDeposit"
        ADD CONSTRAINT "WalletDeposit_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
