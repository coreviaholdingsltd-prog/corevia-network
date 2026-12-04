ALTER TABLE "BusinessCampaignProposal"
  ADD COLUMN "riskStatus" TEXT NOT NULL DEFAULT 'PENDING_SCREEN',
  ADD COLUMN "riskScore" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "riskSignals" JSONB,
  ADD COLUMN "riskCheckedAt" TIMESTAMP(3);

CREATE INDEX "BusinessCampaignProposal_riskStatus_createdAt_idx"
  ON "BusinessCampaignProposal"("riskStatus", "createdAt");
