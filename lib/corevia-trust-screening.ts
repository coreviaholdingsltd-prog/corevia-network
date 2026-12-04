export type TrustScreenResult = {
  score: number;
  status: "CLEAR" | "REVIEW" | "QUARANTINED";
  signals: string[];
};

// Deterministic content-risk triage only. It does not prove identity, registration,
// solvency, ownership, or intent. Never use this score to release funds.
export function screenTrustSubmission(input: {
  businessName?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  objective?: string;
  deliverables?: string;
  successMetrics?: string;
  recentSubmissionsFromContact?: number;
}) : TrustScreenResult {
  const combined = [
    input.businessName, input.contactName, input.objective,
    input.deliverables, input.successMetrics,
  ].filter(Boolean).join(" ").toLowerCase();
  const signals: string[] = [];
  let score = 0;

  const patterns: Array<[RegExp, number, string]> = [
    [/guaranteed (?:income|profit|returns|earnings)|risk[- ]free (?:investment|returns)/i, 35, "GUARANTEED_RETURN_CLAIM"],
    [/(?:pay|send|deposit).{0,35}(?:registration|joining|activation) fee|fee.{0,25}to unlock (?:work|earnings|job)/i, 35, "UPFRONT_ACCESS_FEE"],
    [/(?:send|share|provide).{0,30}(?:password|one[- ]time password|otp|pin)/i, 50, "CREDENTIAL_REQUEST"],
    [/(?:crypto|bitcoin|usdt).{0,45}(?:wallet|deposit|investment)|(?:wallet|deposit).{0,45}(?:crypto|bitcoin|usdt)/i, 25, "CRYPTO_PAYMENT_REQUEST"],
    [/(?:pay|transfer).{0,35}(?:personal number|private account|individual account)/i, 25, "OFF_PLATFORM_PAYMENT_REQUEST"],
    [/(?:act now|limited slots|urgent).{0,50}(?:pay|deposit|transfer)/i, 15, "HIGH_PRESSURE_PAYMENT_LANGUAGE"],
  ];

  for (const [pattern, points, signal] of patterns) {
    if (pattern.test(combined)) {
      score += points;
      signals.push(signal);
    }
  }

  const urls = combined.match(/https?:\/\/[^\s]+/g) ?? [];
  if (urls.length >= 4) {
    score += 15;
    signals.push("EXCESSIVE_EXTERNAL_LINKS");
  }
  if (/(?:bit\.ly|tinyurl\.com|t\.me)\//i.test(combined)) {
    score += 10;
    signals.push("SHORTENED_OR_MESSAGING_LINK");
  }

  const repeated = Math.max(0, input.recentSubmissionsFromContact ?? 0);
  if (repeated >= 5) {
    score += 35;
    signals.push("REPEATED_SUBMISSIONS_HIGH_VOLUME");
  } else if (repeated >= 2) {
    score += 20;
    signals.push("REPEATED_SUBMISSIONS");
  }

  const email = (input.contactEmail ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    score += 20;
    signals.push("CONTACT_EMAIL_INVALID");
  }

  score = Math.min(100, score);
  const status = score >= 50 ? "QUARANTINED" : score >= 20 ? "REVIEW" : "CLEAR";
  return { score, status, signals };
}
