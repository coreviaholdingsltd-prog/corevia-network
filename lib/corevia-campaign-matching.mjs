const STOP_WORDS = new Set(["about","after","also","and","are","for","from","have","into","its","more","must","that","the","their","this","with","will","work","your","you","campaign","business","client","deliverable","deliverables","project","task"]);

/** @typedef {{ id: string, membershipStatus: string, memberProfile: { skills: string } | null }} CampaignContributor */

/** @param {unknown} value */
function terms(value) {
  return new Set(String(value ?? "").toLowerCase().match(/[a-z0-9+#.-]{2,}/g)?.filter((word) => !STOP_WORDS.has(word)) ?? []);
}

/**
 * Deterministic skill matching only. It ranks candidates; it does not certify
 * identity, guarantee work quality, or authorize a payment.
 *
 * @param {{ requiredSkills?: string, deliverables?: string, objective?: string, contributors?: CampaignContributor[], limit?: number }} options
 */
export function rankCampaignContributors({ requiredSkills = "", deliverables = "", objective = "", contributors = [], limit = 10 }) {
  const required = new Set([...terms(requiredSkills), ...terms(deliverables), ...terms(objective)]);
  if (required.size === 0) return [];
  const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 10)));

  return contributors
    .filter((member) => member?.membershipStatus === "ACTIVE" && member?.id && member?.memberProfile)
    .map((member) => {
      const profile = member.memberProfile;
      const skills = terms(profile.skills);
      const matched = [...required].filter((term) => skills.has(term));
      const score = Math.round((matched.length / required.size) * 100);
      return {
        contributorId: member.id,
        score,
        reasons: matched.slice(0, 12).map((term) => `SKILL_MATCH:${term}`),
      };
    })
    .filter((candidate) => candidate.score >= 20)
    .sort((a, b) => b.score - a.score || a.contributorId.localeCompare(b.contributorId))
    .slice(0, safeLimit);
}
