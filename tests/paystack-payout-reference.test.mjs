import test from "node:test";
import assert from "node:assert/strict";
import { buildPaystackPayoutReference } from "../lib/paystack-payout-reference.mjs";

test("builds the deterministic Paystack reference used by payout submission", () => {
  assert.equal(
    buildPaystackPayoutReference("cvwd-de920a4e4e3a1f29f90432f148d571a7"),
    "cvp-cvwd-de920a4e4e3a1f29f90432f148d571a7",
  );
});

test("rejects a reference with no valid characters", () => {
  assert.throws(() => buildPaystackPayoutReference("!!!"), /reference is required/i);
});
