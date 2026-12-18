import { NextResponse } from "next/server";

export const runtime = "nodejs";

// New stage-specific payment verification is disabled with the retired
// stage-checkout model. Historical payment rows are retained unchanged.
export async function POST() {
  return NextResponse.json({
    error: "Separate stage payments are not part of the Computer & Digital Skills package. No stage entitlement was activated.",
    packagePriceKsh: 1500,
    checkoutEnabled: false,
  }, { status: 409 });
}
