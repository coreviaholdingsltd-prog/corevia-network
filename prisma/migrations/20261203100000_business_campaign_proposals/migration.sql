CREATE TABLE "BusinessCampaignProposal" (
    "id" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT,
    "objective" TEXT NOT NULL,
    "audienceLocation" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "budgetKsh" DECIMAL(14,2) NOT NULL,
    "preferredDates" TEXT,
    "successMetrics" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "adminNotes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BusinessCampaignProposal_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BusinessCampaignProposal_status_createdAt_idx"
ON "BusinessCampaignProposal"("status", "createdAt");

CREATE INDEX "BusinessCampaignProposal_contactEmail_createdAt_idx"
ON "BusinessCampaignProposal"("contactEmail", "createdAt");
