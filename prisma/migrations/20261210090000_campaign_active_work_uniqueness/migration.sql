-- Database-enforced idempotency for campaign matching and delivery intake.
-- Partial unique indexes allow declined/expired assignments and reviewed/rejected
-- deliveries to remain as history while preventing duplicate active work.
--
-- If legacy duplicate active rows exist, this migration intentionally fails
-- rather than silently deleting or rewriting business records. Resolve those
-- rows through an audited human review before retrying the migration.

CREATE UNIQUE INDEX "CampaignContributorAssignment_one_active_per_proposal_key"
ON "CampaignContributorAssignment" ("proposalId")
WHERE "status" IN ('OFFERED', 'ACCEPTED');

CREATE UNIQUE INDEX "CampaignDeliverySubmission_one_active_per_assignment_key"
ON "CampaignDeliverySubmission" ("assignmentId")
WHERE "assignmentId" IS NOT NULL
  AND "status" IN ('SUBMITTED', 'UNDER_REVIEW');
