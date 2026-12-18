-- Additive Academy parent-programme enrolment and access records.
-- Existing AcademyEnrollment, lesson, assessment, project, certificate and
-- payment rows are intentionally not updated or backfilled.
CREATE TYPE "AcademyProgrammeEnrollmentStatus" AS ENUM (
  'PENDING_PAYMENT',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED'
);

CREATE TABLE "AcademyProgrammeEnrollment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "programmeId" TEXT NOT NULL,
  "mappingVersion" INTEGER NOT NULL DEFAULT 1,
  "status" "AcademyProgrammeEnrollmentStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "amountPaid" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "activatedAt" TIMESTAMP(3),
  CONSTRAINT "AcademyProgrammeEnrollment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyProgrammeAccessGrant" (
  "id" TEXT NOT NULL,
  "programmeEnrollmentId" TEXT NOT NULL,
  "courseId" TEXT NOT NULL,
  "childEnrollmentId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademyProgrammeAccessGrant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyProgrammePayment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "programmeEnrollmentId" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "provider" TEXT NOT NULL,
  "providerReference" TEXT NOT NULL,
  "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademyProgrammePayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademyProgrammeEnrollment_userId_programmeId_key"
  ON "AcademyProgrammeEnrollment"("userId", "programmeId");
CREATE INDEX "AcademyProgrammeEnrollment_userId_status_idx"
  ON "AcademyProgrammeEnrollment"("userId", "status");
CREATE UNIQUE INDEX "AcademyProgrammeAccessGrant_programmeEnrollmentId_courseId_key"
  ON "AcademyProgrammeAccessGrant"("programmeEnrollmentId", "courseId");
CREATE UNIQUE INDEX "AcademyProgrammeAccessGrant_childEnrollmentId_key"
  ON "AcademyProgrammeAccessGrant"("childEnrollmentId");
CREATE INDEX "AcademyProgrammeAccessGrant_courseId_idx"
  ON "AcademyProgrammeAccessGrant"("courseId");
CREATE UNIQUE INDEX "AcademyProgrammePayment_providerReference_key"
  ON "AcademyProgrammePayment"("providerReference");
CREATE INDEX "AcademyProgrammePayment_userId_createdAt_idx"
  ON "AcademyProgrammePayment"("userId", "createdAt");
CREATE INDEX "AcademyProgrammePayment_programmeEnrollmentId_status_idx"
  ON "AcademyProgrammePayment"("programmeEnrollmentId", "status");

ALTER TABLE "AcademyProgrammeEnrollment"
  ADD CONSTRAINT "AcademyProgrammeEnrollment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammeAccessGrant"
  ADD CONSTRAINT "AcademyProgrammeAccessGrant_programmeEnrollmentId_fkey"
  FOREIGN KEY ("programmeEnrollmentId") REFERENCES "AcademyProgrammeEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammeAccessGrant"
  ADD CONSTRAINT "AcademyProgrammeAccessGrant_childEnrollmentId_fkey"
  FOREIGN KEY ("childEnrollmentId") REFERENCES "AcademyEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammePayment"
  ADD CONSTRAINT "AcademyProgrammePayment_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyProgrammePayment"
  ADD CONSTRAINT "AcademyProgrammePayment_programmeEnrollmentId_fkey"
  FOREIGN KEY ("programmeEnrollmentId") REFERENCES "AcademyProgrammeEnrollment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
