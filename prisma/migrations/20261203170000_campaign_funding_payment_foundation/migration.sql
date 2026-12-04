CREATE TABLE "CampaignFundingPayment" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'PAYSTACK',
    "providerReference" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "totalAmountKsh" DECIMAL(14,2) NOT NULL,
    "contributorBudgetKsh" DECIMAL(14,2) NOT NULL,
    "serviceFeeKsh" DECIMAL(14,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CampaignFundingPayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignFundingPayment_providerReference_key"
ON "CampaignFundingPayment"("providerReference");

CREATE INDEX "CampaignFundingPayment_proposalId_status_createdAt_idx"
ON "CampaignFundingPayment"("proposalId", "status", "createdAt");

CREATE INDEX "CampaignFundingPayment_status_createdAt_idx"
ON "CampaignFundingPayment"("status", "createdAt");

ALTER TABLE "CampaignFundingPayment"
ADD CONSTRAINT "CampaignFundingPayment_proposalId_fkey"
FOREIGN KEY ("proposalId") REFERENCES "BusinessCampaignProposal"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
