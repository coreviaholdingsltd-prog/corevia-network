-- Durable operational audit for company Till settlement worker invocations.
-- No payment or settlement rows are modified by this migration.
CREATE TABLE "CoreviaTillSettlementRun" (
    "id" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "httpStatus" INTEGER NOT NULL,
    "reference" TEXT,
    "amountKsh" DECIMAL(14,2),
    "details" JSONB,
    "error" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CoreviaTillSettlementRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CoreviaTillSettlementRun_createdAt_idx" ON "CoreviaTillSettlementRun"("createdAt");
CREATE INDEX "CoreviaTillSettlementRun_outcome_createdAt_idx" ON "CoreviaTillSettlementRun"("outcome", "createdAt");
CREATE INDEX "CoreviaTillSettlementRun_reference_idx" ON "CoreviaTillSettlementRun"("reference");
