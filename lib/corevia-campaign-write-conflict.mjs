/**
 * Classify database races for campaign work intake.
 * A uniqueness or serializable-write conflict is a safe human-visible conflict,
 * not a reason to retry blindly and risk creating duplicate work.
 */
export function isCampaignWriteConflict(error) {
  return error !== null &&
    typeof error === "object" &&
    ["P2002", "P2034"].includes(error.code);
}
