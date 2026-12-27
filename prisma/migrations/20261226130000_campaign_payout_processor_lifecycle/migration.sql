ALTER TABLE "CampaignPayoutAllocation"
  ADD COLUMN "beneficiaryPhone" TEXT,
  ADD COLUMN "recipientCode" TEXT,
  ADD COLUMN "processorStatus" TEXT,
  ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "initiatedAt" TIMESTAMP(3),
  ADD COLUMN "settledAt" TIMESTAMP(3),
  ADD COLUMN "lastVerifiedAt" TIMESTAMP(3);

CREATE INDEX "CampaignPayoutAllocation_status_updatedAt_idx"
  ON "CampaignPayoutAllocation"("status", "updatedAt");

CREATE INDEX "CampaignPayoutAllocation_status_initiatedAt_idx"
  ON "CampaignPayoutAllocation"("status", "initiatedAt");
