-- Add a parent transfer record for batched company fee remittances.
-- Existing individual ledger-linked settlement rows remain intact and unbatched.
CREATE TABLE "CoreviaTillSettlementBatch" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "recipientCode" TEXT,
    "transferCode" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "initiatedAt" TIMESTAMP(3),
    "settledAt" TIMESTAMP(3),
    CONSTRAINT "CoreviaTillSettlementBatch_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "CoreviaTillSettlement"
ADD COLUMN "batchId" TEXT;

CREATE UNIQUE INDEX "CoreviaTillSettlementBatch_reference_key"
ON "CoreviaTillSettlementBatch"("reference");
CREATE UNIQUE INDEX "CoreviaTillSettlementBatch_transferCode_key"
ON "CoreviaTillSettlementBatch"("transferCode");
CREATE INDEX "CoreviaTillSettlementBatch_status_createdAt_idx"
ON "CoreviaTillSettlementBatch"("status", "createdAt");
CREATE INDEX "CoreviaTillSettlementBatch_status_updatedAt_idx"
ON "CoreviaTillSettlementBatch"("status", "updatedAt");
CREATE INDEX "CoreviaTillSettlement_batchId_idx"
ON "CoreviaTillSettlement"("batchId");

ALTER TABLE "CoreviaTillSettlement"
ADD CONSTRAINT "CoreviaTillSettlement_batchId_fkey"
FOREIGN KEY ("batchId") REFERENCES "CoreviaTillSettlementBatch"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
