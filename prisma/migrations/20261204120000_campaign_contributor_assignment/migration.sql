CREATE TABLE "CampaignContributorAssignment" (
  "id" TEXT NOT NULL,
  "proposalId" TEXT NOT NULL,
  "contributorId" TEXT NOT NULL,
  "amountKsh" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "status" TEXT NOT NULL DEFAULT 'OFFERED',
  "matchScore" INTEGER NOT NULL DEFAULT 0,
  "matchReasons" JSONB,
  "offeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "respondedAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CampaignContributorAssignment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CampaignContributorAssignment_amountKsh_check" CHECK ("amountKsh" > 0),
  CONSTRAINT "CampaignContributorAssignment_currency_check" CHECK ("currency" = 'KES'),
  CONSTRAINT "CampaignContributorAssignment_status_check" CHECK ("status" IN ('OFFERED','ACCEPTED','DECLINED','EXPIRED','CANCELLED'))
);
CREATE UNIQUE INDEX "CampaignContributorAssignment_proposalId_contributorId_key" ON "CampaignContributorAssignment"("proposalId","contributorId");
CREATE INDEX "CampaignContributorAssignment_proposalId_status_createdAt_idx" ON "CampaignContributorAssignment"("proposalId","status","createdAt");
CREATE INDEX "CampaignContributorAssignment_contributorId_status_createdAt_idx" ON "CampaignContributorAssignment"("contributorId","status","createdAt");
ALTER TABLE "CampaignContributorAssignment" ADD CONSTRAINT "CampaignContributorAssignment_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "BusinessCampaignProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignContributorAssignment" ADD CONSTRAINT "CampaignContributorAssignment_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignDeliverySubmission" ADD COLUMN "assignmentId" TEXT;
CREATE INDEX "CampaignDeliverySubmission_assignmentId_submittedAt_idx" ON "CampaignDeliverySubmission"("assignmentId","submittedAt");
ALTER TABLE "CampaignDeliverySubmission" ADD CONSTRAINT "CampaignDeliverySubmission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CampaignContributorAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
