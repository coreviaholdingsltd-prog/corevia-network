ALTER TABLE "BusinessCampaignProposal"
ADD COLUMN "serviceTier" TEXT NOT NULL DEFAULT 'STARTER',
ADD COLUMN "serviceFeePercent" DECIMAL(5,2) NOT NULL DEFAULT 10,
ADD COLUMN "serviceFeeKsh" DECIMAL(14,2) NOT NULL DEFAULT 0,
ADD COLUMN "totalAmountKsh" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- Preserve legacy budgets as contributor allocations and disclose the standard fee.
UPDATE "BusinessCampaignProposal"
SET "serviceFeeKsh" = ROUND("budgetKsh" * 0.10, 2),
    "totalAmountKsh" = "budgetKsh" + ROUND("budgetKsh" * 0.10, 2)
WHERE "serviceTier" = 'STARTER';
