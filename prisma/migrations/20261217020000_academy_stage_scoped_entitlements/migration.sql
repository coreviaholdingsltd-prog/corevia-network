-- Additive stage-specific Academy entitlements.
-- This migration does not update legacy parent enrolments, child learning records,
-- wallet balances, payment records, or existing Till settlement rows.
CREATE TYPE "AcademyProgrammeStage" AS ENUM (
  'Certificate',
  'Diploma',
  'Degree',
  'Masters',
  'PhD'
);

CREATE TABLE "AcademyProgrammeStageEnrollment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "programmeId" TEXT NOT NULL,
  "stage" "AcademyProgrammeStage" NOT NULL,
  "mappingVersion" INTEGER NOT NULL DEFAULT 1,
  "status" "AcademyProgrammeEnrollmentStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "amountPaid" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "activatedAt" TIMESTAMP(3),
  CONSTRAINT "AcademyProgrammeStageEnrollment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyProgrammeStagePayment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "stageEnrollmentId" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "provider" TEXT NOT NULL,
  "providerReference" TEXT NOT NULL,
  "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademyProgrammeStagePayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademyProgrammeStageEnrollment_userId_programmeId_stage_key"
  ON "AcademyProgrammeStageEnrollment"("userId", "programmeId", "stage");
CREATE INDEX "AcademyProgrammeStageEnrollment_userId_status_idx"
  ON "AcademyProgrammeStageEnrollment"("userId", "status");
CREATE INDEX "AcademyProgrammeStageEnrollment_programmeId_stage_status_idx"
  ON "AcademyProgrammeStageEnrollment"("programmeId", "stage", "status");
CREATE UNIQUE INDEX "AcademyProgrammeStagePayment_providerReference_key"
  ON "AcademyProgrammeStagePayment"("providerReference");
CREATE INDEX "AcademyProgrammeStagePayment_userId_createdAt_idx"
  ON "AcademyProgrammeStagePayment"("userId", "createdAt");
CREATE INDEX "AcademyProgrammeStagePayment_stageEnrollmentId_status_idx"
  ON "AcademyProgrammeStagePayment"("stageEnrollmentId", "status");

ALTER TABLE "AcademyProgrammeStageEnrollment"
  ADD CONSTRAINT "AcademyProgrammeStageEnrollment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammeStagePayment"
  ADD CONSTRAINT "AcademyProgrammeStagePayment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammeStagePayment"
  ADD CONSTRAINT "AcademyProgrammeStagePayment_stageEnrollmentId_fkey"
  FOREIGN KEY ("stageEnrollmentId") REFERENCES "AcademyProgrammeStageEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
