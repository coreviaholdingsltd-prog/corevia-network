import test from "node:test";
import assert from "node:assert/strict";
import { resolvePortfolioVisibility } from "../lib/portfolio-privacy.mjs";

test("honours an explicit public choice", () => {
  assert.equal(resolvePortfolioVisibility(true, false), true);
});

test("honours an explicit private choice", () => {
  assert.equal(resolvePortfolioVisibility(false, true), false);
});

test("preserves existing visibility when omitted", () => {
  assert.equal(resolvePortfolioVisibility(undefined, true), true);
  assert.equal(resolvePortfolioVisibility(undefined, false), false);
});

test("defaults a new profile to private when visibility is omitted", () => {
  assert.equal(resolvePortfolioVisibility(undefined, undefined), false);
  assert.equal(resolvePortfolioVisibility(null, null), false);
});
