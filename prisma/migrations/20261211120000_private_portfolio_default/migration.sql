-- Existing profile visibility choices are preserved. Only the database default for new rows changes.
ALTER TABLE "MemberProfile" ALTER COLUMN "isPublic" SET DEFAULT false;
