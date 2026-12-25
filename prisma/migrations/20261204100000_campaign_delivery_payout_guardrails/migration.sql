CREATE TABLE "CampaignDeliverySubmission" (
  "id" TEXT NOT NULL,
  "proposalId" TEXT NOT NULL,
  "contributorId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "evidenceUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedBy" TEXT,
  "reviewNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CampaignDeliverySubmission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CampaignPayoutAllocation" (
  "id" TEXT NOT NULL,
  "proposalId" TEXT NOT NULL,
  "contributorId" TEXT NOT NULL,
  "deliverySubmissionId" TEXT NOT NULL,
  "amountKsh" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "status" TEXT NOT NULL DEFAULT 'HELD',
  "recipientVerifiedAt" TIMESTAMP(3),
  "recipientVerifiedBy" TEXT,
  "releaseApprovedAt" TIMESTAMP(3),
  "releaseApprovedBy" TEXT,
  "payoutReference" TEXT,
  "providerTransferCode" TEXT,
  "paidAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CampaignPayoutAllocation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CampaignPayoutAllocation_amountKsh_check" CHECK ("amountKsh" > 0)
);

CREATE UNIQUE INDEX "CampaignPayoutAllocation_deliverySubmissionId_key" ON "CampaignPayoutAllocation"("deliverySubmissionId");
CREATE UNIQUE INDEX "CampaignPayoutAllocation_payoutReference_key" ON "CampaignPayoutAllocation"("payoutReference");
CREATE UNIQUE INDEX "CampaignPayoutAllocation_providerTransferCode_key" ON "CampaignPayoutAllocation"("providerTransferCode");
CREATE INDEX "CampaignDeliverySubmission_proposalId_status_submittedAt_idx" ON "CampaignDeliverySubmission"("proposalId", "status", "submittedAt");
CREATE INDEX "CampaignDeliverySubmission_contributorId_submittedAt_idx" ON "CampaignDeliverySubmission"("contributorId", "submittedAt");
CREATE INDEX "CampaignPayoutAllocation_proposalId_status_createdAt_idx" ON "CampaignPayoutAllocation"("proposalId", "status", "createdAt");
CREATE INDEX "CampaignPayoutAllocation_contributorId_status_createdAt_idx" ON "CampaignPayoutAllocation"("contributorId", "status", "createdAt");

ALTER TABLE "CampaignDeliverySubmission" ADD CONSTRAINT "CampaignDeliverySubmission_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "BusinessCampaignProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignDeliverySubmission" ADD CONSTRAINT "CampaignDeliverySubmission_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignPayoutAllocation" ADD CONSTRAINT "CampaignPayoutAllocation_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "BusinessCampaignProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignPayoutAllocation" ADD CONSTRAINT "CampaignPayoutAllocation_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CampaignPayoutAllocation" ADD CONSTRAINT "CampaignPayoutAllocation_deliverySubmissionId_fkey" FOREIGN KEY ("deliverySubmissionId") REFERENCES "CampaignDeliverySubmission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
