import test from "node:test";
import assert from "node:assert/strict";
import { validateWalletDepositPayment } from "../lib/wallet-deposit-guard.mjs";

const valid = {
  reference: "CV-DEP-1765000000000-ABCDEF1234",
  amount: 12500,
  currency: "KES",
  status: "success",
  metadata: { purpose: "COREVIA_WALLET_DEPOSIT", userId: "member-1" },
};

test("accepts a matching successful KES wallet deposit", () => {
  assert.deepEqual(validateWalletDepositPayment(valid, "member-1"), {
    reference: valid.reference,
    metadataUserId: "member-1",
    amount: 12500,
  });
});

test("rejects non-success, wrong currency, and non-integer amounts", () => {
  for (const patch of [
    { status: "pending" },
    { currency: "USD" },
    { amount: 12500.5 },
    { amount: Number.MAX_SAFE_INTEGER + 1 },
    { amount: 0 },
  ]) {
    assert.throws(() => validateWalletDepositPayment({ ...valid, ...patch }, "member-1"));
  }
});

test("rejects missing or malformed references and wrong payment purpose", () => {
  for (const patch of [
    { reference: "" },
    { reference: "OTHER-REFERENCE" },
    { metadata: { ...valid.metadata, purpose: "MEMBERSHIP" } },
    { metadata: { userId: "member-1" } },
  ]) {
    assert.throws(() => validateWalletDepositPayment({ ...valid, ...patch }, "member-1"));
  }
});

test("rejects missing or mismatched member identity", () => {
  assert.throws(() => validateWalletDepositPayment({
    ...valid, metadata: { ...valid.metadata, userId: "" },
  }, "member-1"));
  assert.throws(() => validateWalletDepositPayment(valid, "member-2"));
});
