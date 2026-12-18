import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Stage-specific checkout is retired. The only supported product is the
// single KSh 1,500 Computer & Digital Skills package covering all five stages.
export async function POST() {
  return NextResponse.json({
    error: "Separate stage checkout is not available. Computer & Digital Skills is offered as one KSh 1,500 package covering all 31 topics across five stages. Package checkout remains closed pending qualified academic approval. No payment was initiated.",
    academicApprovalStatus: "PENDING_REVIEW",
    packagePriceKsh: 1500,
    checkoutEnabled: false,
  }, { status: 409 });
}
