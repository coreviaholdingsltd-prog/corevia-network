CREATE TYPE "AcademyAcademicDecision" AS ENUM ('APPROVED', 'REVISION_REQUIRED', 'REJECTED');

CREATE TABLE "AcademyAcademicReference" (
  "id" TEXT NOT NULL,
  "courseId" TEXT NOT NULL,
  "stageKey" TEXT NOT NULL DEFAULT 'FOUNDATION',
  "title" TEXT NOT NULL,
  "authors" TEXT NOT NULL,
  "publication" TEXT NOT NULL,
  "publicationYear" INTEGER,
  "url" TEXT,
  "doi" TEXT,
  "sourceType" TEXT NOT NULL,
  "verificationNotes" TEXT,
  "verified" BOOLEAN NOT NULL DEFAULT false,
  "verifiedBy" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademyAcademicReference_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyAcademicReviewer" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "expertise" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademyAcademicReviewer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyAcademicSignoff" (
  "id" TEXT NOT NULL,
  "courseId" TEXT NOT NULL,
  "stageKey" TEXT NOT NULL,
  "reviewerEmail" TEXT NOT NULL,
  "reviewerName" TEXT NOT NULL,
  "decision" "AcademyAcademicDecision" NOT NULL,
  "criteria" JSONB NOT NULL,
  "notes" TEXT NOT NULL,
  "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademyAcademicSignoff_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AcademyAcademicReference_courseId_stageKey_title_key"
  ON "AcademyAcademicReference"("courseId", "stageKey", "title");
CREATE INDEX "AcademyAcademicReference_courseId_stageKey_verified_idx"
  ON "AcademyAcademicReference"("courseId", "stageKey", "verified");
CREATE UNIQUE INDEX "AcademyAcademicReviewer_email_key"
  ON "AcademyAcademicReviewer"("email");
CREATE INDEX "AcademyAcademicReviewer_active_email_idx"
  ON "AcademyAcademicReviewer"("active", "email");
CREATE INDEX "AcademyAcademicSignoff_courseId_stageKey_decision_signedAt_idx"
  ON "AcademyAcademicSignoff"("courseId", "stageKey", "decision", "signedAt");
CREATE INDEX "AcademyAcademicSignoff_reviewerEmail_signedAt_idx"
  ON "AcademyAcademicSignoff"("reviewerEmail", "signedAt");
