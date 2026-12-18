-- Link stage-specific paid entitlements to their child learning records.
ALTER TABLE "AcademyEnrollment"
  ADD COLUMN "stageProgrammeEnrollmentId" TEXT;

CREATE INDEX "AcademyEnrollment_stageProgrammeEnrollmentId_idx"
  ON "AcademyEnrollment"("stageProgrammeEnrollmentId");

ALTER TABLE "AcademyEnrollment"
  ADD CONSTRAINT "AcademyEnrollment_stageProgrammeEnrollmentId_fkey"
  FOREIGN KEY ("stageProgrammeEnrollmentId") REFERENCES "AcademyProgrammeStageEnrollment"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
