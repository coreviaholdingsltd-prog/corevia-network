export function resolvePortfolioVisibility(requested, existing) {
  if (typeof requested === "boolean") return requested;
  if (typeof existing === "boolean") return existing;
  return false;
}
