-- Preserve the existing public proposal intake while associating signed-in
-- member submissions with their account for secure, owner-scoped checkout.
ALTER TABLE "BusinessCampaignProposal"
ADD COLUMN "ownerUserId" TEXT;

CREATE INDEX "BusinessCampaignProposal_ownerUserId_createdAt_idx"
ON "BusinessCampaignProposal"("ownerUserId", "createdAt");

ALTER TABLE "BusinessCampaignProposal"
ADD CONSTRAINT "BusinessCampaignProposal_ownerUserId_fkey"
FOREIGN KEY ("ownerUserId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
