import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCampaignAdmin } from "@/lib/campaign-admin-auth";
import { campaignPayoutTestMode, validCampaignRecipient } from "@/lib/corevia-campaign-payout-processor.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";

export async function POST(request: Request) {
  const access = await getCampaignAdmin();
  if (!access.user) return NextResponse.json({ error: access.error }, { status: access.status });

  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!campaignPayoutTestMode(process.env, process.env.VERCEL_ENV) || !key) {
    return NextResponse.json({ error: "Recipient registration is available only in explicitly enabled Preview test mode." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid recipient verification request." }, { status: 400 }); }

  const allocationId = clean(body.allocationId);
  const phone = clean(body.beneficiaryPhone).replace(/[\s()+-]/g, "");
  const recipientName = clean(body.recipientName);
  const evidence = clean(body.verificationEvidence);
  if (!allocationId || !/^254[17]\d{8}$/.test(phone) || recipientName.length < 2 || recipientName.length > 120 || evidence.length < 30 || evidence.length > 2000) {
    return NextResponse.json({ error: "Provide the allocation, Kenyan M-PESA number, beneficiary name, and at least 30 characters describing the independently checked ownership evidence." }, { status: 400 });
  }

  const allocation = await prisma.campaignPayoutAllocation.findUnique({
    where: { id: allocationId },
    select: {
      id: true, status: true, payoutReference: true, recipientCode: true,
      recipientVerifiedAt: true, recipientVerifiedBy: true,
      deliverySubmission: { select: { reviewedBy: true } },
    },
  });
  if (!allocation) return NextResponse.json({ error: "Campaign payout allocation not found." }, { status: 404 });
  if (allocation.status !== "HELD" || allocation.payoutReference || allocation.recipientCode || allocation.recipientVerifiedAt) {
    return NextResponse.json({ error: "This allocation is no longer eligible for recipient registration." }, { status: 409 });
  }
  if (allocation.deliverySubmission.reviewedBy?.toLowerCase() === access.user.email.toLowerCase()) {
    return NextResponse.json({ error: "The delivery reviewer cannot verify the payout beneficiary." }, { status: 409 });
  }

  let response: Response;
  let payload: Record<string, unknown> | null;
  try {
    response = await fetch("https://api.paystack.co/transferrecipient", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "mobile_money",
        name: recipientName,
        account_number: phone,
        bank_code: "MPESA",
        currency: "KES",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const parsed: unknown = await response.json().catch(() => null);
    payload = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return NextResponse.json({ error: "Paystack recipient registration could not be confirmed. No recipient was recorded; retry only after checking Paystack." }, { status: 503 });
  }

  const recipientData = payload?.data && typeof payload.data === "object"
    ? payload.data as Record<string, unknown>
    : null;
  const recipientCode = clean(recipientData?.recipient_code);
  if (!response.ok || !recipientCode || !validCampaignRecipient(payload, recipientCode, phone)) {
    return NextResponse.json({ error: "Paystack did not confirm an exact KES M-PESA recipient match. No payout release was approved." }, { status: 502 });
  }

  const saved = await prisma.campaignPayoutAllocation.updateMany({
    where: {
      id: allocation.id,
      status: "HELD",
      payoutReference: null,
      recipientCode: null,
      recipientVerifiedAt: null,
    },
    data: {
      beneficiaryPhone: phone,
      recipientCode,
      recipientVerifiedAt: new Date(),
      recipientVerifiedBy: access.user.email,
      recipientVerificationEvidence: evidence,
      processorStatus: "queued",
      lastError: null,
    },
  });
  if (saved.count !== 1) {
    return NextResponse.json({ error: "Recipient was created with Paystack but the allocation changed before it could be recorded. Check Paystack before retrying." }, { status: 409 });
  }

  return NextResponse.json({
    recipientVerified: true,
    allocationId,
    message: "Paystack recipient matches the submitted M-PESA destination. A different authorised staff member must still record release approval.",
  });
}
