import test from "node:test";
import assert from "node:assert/strict";
import { rankCampaignContributors } from "../lib/corevia-campaign-matching.mjs";

const members = [
  { id: "a", membershipStatus: "ACTIVE", memberProfile: { skills: "React TypeScript UI design" } },
  { id: "b", membershipStatus: "ACTIVE", memberProfile: { skills: "SEO content writing" } },
  { id: "c", membershipStatus: "PENDING", memberProfile: { skills: "React TypeScript" } },
  { id: "d", membershipStatus: "ACTIVE", memberProfile: null },
];

test("ranks active contributors by overlap with campaign requirements", () => {
  const ranked = rankCampaignContributors({
    requiredSkills: "React TypeScript",
    deliverables: "UI design",
    contributors: members,
  });
  assert.equal(ranked[0].contributorId, "a");
  assert.equal(ranked[0].score, 100);
  assert.equal(ranked.length, 1);
});

test("excludes non-active members and members without a profile", () => {
  const ranked = rankCampaignContributors({
    requiredSkills: "React TypeScript",
    contributors: members,
  });
  assert.deepEqual(ranked.map((item) => item.contributorId), ["a"]);
});

test("returns no matches for empty requirements and applies a bounded limit", () => {
  assert.deepEqual(rankCampaignContributors({ contributors: members }), []);
  const ranked = rankCampaignContributors({
    requiredSkills: "React TypeScript UI design SEO content writing",
    contributors: [
      ...members,
      { id: "e", membershipStatus: "ACTIVE", memberProfile: { skills: "React" } },
      { id: "f", membershipStatus: "ACTIVE", memberProfile: { skills: "SEO" } },
    ],
    limit: 1,
  });
  assert.equal(ranked.length, 1);
});

test("uses deterministic contributor-id ordering when scores tie", () => {
  const ranked = rankCampaignContributors({
    requiredSkills: "React TypeScript",
    contributors: [
      { id: "z-member", membershipStatus: "ACTIVE", memberProfile: { skills: "React" } },
      { id: "a-member", membershipStatus: "ACTIVE", memberProfile: { skills: "TypeScript" } },
    ],
  });
  assert.deepEqual(ranked.map((item) => item.contributorId), ["a-member", "z-member"]);
  assert.deepEqual(ranked.map((item) => item.score), [50, 50]);
});

test("accepts the minimum 20 percent match but rejects weaker matches", () => {
  const ranked = rankCampaignContributors({
    requiredSkills: "React TypeScript Python SQL design",
    contributors: [
      { id: "minimum", membershipStatus: "ACTIVE", memberProfile: { skills: "React" } },
      { id: "below", membershipStatus: "ACTIVE", memberProfile: { skills: "Python SQL" } },
    ],
  });
  assert.deepEqual(ranked.map((item) => item.contributorId), ["minimum"]);
  assert.equal(ranked[0].score, 20);
});

test("normalizes case and punctuation without treating stop words as skills", () => {
  const ranked = rankCampaignContributors({
    requiredSkills: "REACT, TypeScript and design",
    contributors: [
      { id: "match", membershipStatus: "ACTIVE", memberProfile: { skills: "react TYPESCRIPT" } },
    ],
  });
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].score, 67);
  assert.deepEqual(ranked[0].reasons, ["SKILL_MATCH:react", "SKILL_MATCH:typescript"]);
});
