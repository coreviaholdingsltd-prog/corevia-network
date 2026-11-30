/** Build the same deterministic provider reference for submission and recovery. */
export function buildPaystackPayoutReference(withdrawalReference) {
  const normalized = String(withdrawalReference ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!normalized) throw new Error("A withdrawal reference is required.");
  return "cvp-" + normalized.slice(-40);
}
