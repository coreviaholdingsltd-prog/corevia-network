import test from "node:test";
import assert from "node:assert/strict";
import { isCampaignWriteConflict } from "../lib/corevia-campaign-write-conflict.mjs";

test("classifies unique-index races as safe conflicts", () => {
  assert.equal(isCampaignWriteConflict({ code: "P2002" }), true);
});

test("classifies serializable transaction races as safe conflicts", () => {
  assert.equal(isCampaignWriteConflict({ code: "P2034" }), true);
});

test("does not hide unrelated database or application failures", () => {
  assert.equal(isCampaignWriteConflict({ code: "P1001" }), false);
  assert.equal(isCampaignWriteConflict(new Error("unexpected")), false);
  assert.equal(isCampaignWriteConflict(null), false);
  assert.equal(isCampaignWriteConflict("P2002"), false);
});
