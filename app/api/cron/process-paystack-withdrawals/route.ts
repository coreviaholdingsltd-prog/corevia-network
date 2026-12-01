
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { applyPaystackTransferOutcome } from "@/lib/paystack-transfer-settlement";
import { evaluateCoreviaTillFloat } from "@/lib/corevia-till-settlement";
import {
  isPaystackPayoutEnabled,
  isPayoutLifecycleVerified,
  isPaystackPreviewTestMode,
} from "@/lib/paystack-payout-guard.mjs";
import { isPaystackKeyCompatibleWithDeployment } from "@/lib/paystack-key-environment.mjs";
import { buildPaystackPayoutReference } from "@/lib/paystack-payout-reference.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PaystackPayload = {
  status?: boolean;
  message?: string;
  data?: {
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    recipient_code?: string;
    transfer_code?: string;
  };
};

const money = (value: unknown) =>
  Math.round(Number(value) * 100) / 100;

async function updateProcessorStatus(
  id: string,
  payoutReference: string,
  processorStatus: string,
  transferCode?: string,
) {
  return prisma.withdrawal.updateMany({
    where: {
      id,
      status: "PROCESSING",
      payoutReference,
    },
    data: {
      processorStatus,
      ...(transferCode ? { transferCode } : {}),
    },
  });
}

/**
 * Process at most one queued member withdrawal per invocation.
 *
 * A deterministic payout reference is committed to the database before
 * recipient registration or transfer submission. All Paystack HTTP requests
 * happen outside Prisma transactions.
 *
 * Ambiguous provider responses remain PROCESSING for reconciliation.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (
    !cronSecret ||
    request.headers.get("authorization") !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const deploymentEnv = process.env.VERCEL_ENV;

  const keyCompatible =
    Boolean(secretKey) &&
    isPaystackKeyCompatibleWithDeployment(deploymentEnv, secretKey!);

  const previewTestMode =
    keyCompatible &&
    isPaystackPreviewTestMode(process.env, deploymentEnv, secretKey);
  const dryRun =
    deploymentEnv === "preview" &&
    previewTestMode &&
    new URL(request.url).searchParams.get("dryRun") === "true";

  const lifecycleApproved =
    isPayoutLifecycleVerified(process.env) || previewTestMode;

  if (!isPaystackPayoutEnabled(process.env, lifecycleApproved)) {
    return NextResponse.json({
      enabled: false,
      mode: previewTestMode ? "preview_test" : "production",
      message:
        "Member payout processor is disabled by operational safeguards.",
    });
  }

  const feeReserve = Number(
    process.env.COREVIA_TILL_TRANSFER_FEE_RESERVE_KSH,
  );

  if (!secretKey || !keyCompatible) {
    return NextResponse.json(
      {
        error:
          "A Paystack key compatible with this deployment is required.",
      },
      { status: 503 },
    );
  }

  if (!Number.isFinite(feeReserve) || feeReserve <= 0) {
    return NextResponse.json(
      { error: "A positive transfer-fee reserve is required." },
      { status: 503 },
    );
  }

  try {
    // Read the provider balance before opening a database transaction.
    const balanceResponse = await fetch(
      "https://api.paystack.co/balance",
      {
        headers: {
          Authorization: "Bearer " + secretKey,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      },
    );

    if (!balanceResponse.ok) {
      return NextResponse.json(
        { skipped: "paystack_balance_unavailable" },
        { status: 503 },
      );
    }

    const balancePayload = await balanceResponse
      .json()
      .catch(() => null);

    const kes = Array.isArray(balancePayload?.data)
      ? balancePayload.data.find(
          (item: { currency?: string }) =>
            String(item.currency ?? "").toUpperCase() === "KES",
        )
      : null;

    const balanceSubunits = Number(kes?.balance);

    if (
      balancePayload?.status !== true ||
      !Number.isFinite(balanceSubunits)
    ) {
      return NextResponse.json(
        { skipped: "paystack_balance_invalid" },
        { status: 503 },
      );
    }

    // Claim and commit the withdrawal before any recipient or transfer call.
    const claimResult = await prisma.$transaction(
      async (tx) => {
        const locks = await tx.$queryRaw<Array<{ locked: boolean }>>`
          SELECT pg_try_advisory_xact_lock(724190112) AS locked
        `;

        if (!locks[0]?.locked) {
          return { skipped: "another_worker_running" as const };
        }

        // Do not submit another member transfer while one is unresolved.
        const unresolved = await tx.withdrawal.findFirst({
          where: {
            status: "PROCESSING",
            payoutReference: { not: null },
          },
          orderBy: { initiatedAt: "asc" },
          select: {
            reference: true,
            payoutReference: true,
          },
        });

        if (unresolved) {
          return {
            skipped:
              "existing_member_transfer_requires_reconciliation" as const,
            reference: unresolved.reference,
          };
        }

        const candidate = await tx.withdrawal.findFirst({
          where: {
            status: "PENDING",
            payoutReference: null,
            OR: [
              { processorStatus: null },
              { processorStatus: "queued" },
            ],
          },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            userId: true,
            amount: true,
            fee: true,
            netAmount: true,
            reference: true,
            beneficiaryPhone: true,
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        });

        if (!candidate) {
          return {
            skipped: "no_pending_member_withdrawals" as const,
          };
        }

        const amount = money(candidate.amount);
        const fee = money(candidate.fee);
        const netAmount = money(candidate.netAmount);
        const phone = String(candidate.beneficiaryPhone ?? "");

        if (
          !Number.isFinite(amount) ||
          amount < 500 ||
          !Number.isFinite(fee) ||
          fee < 0 ||
          !Number.isFinite(netAmount) ||
          netAmount <= 0 ||
          Math.abs(amount - fee - netAmount) > 0.01 ||
          !/^254[17]\d{8}$/.test(phone)
        ) {
          if (!dryRun) {
            await tx.withdrawal.updateMany({
              where: {
                id: candidate.id,
                status: "PENDING",
              },
              data: {
                processorStatus:
                  "invalid_queue_record_manual_review",
              },
            });
          }

          return {
            skipped: "invalid_queue_record_manual_review" as const,
            reference: candidate.reference,
          };
        }

        const [
          walletLiabilities,
          pendingPayouts,
          queuedTill,
        ] = await Promise.all([
          tx.wallet.aggregate({
            _sum: { balance: true },
          }),
          tx.withdrawal.aggregate({
            where: {
              status: {
                in: ["PENDING", "PROCESSING"],
              },
            },
            _sum: { netAmount: true },
          }),
          tx.coreviaTillSettlement.aggregate({
            where: {
              status: {
                in: ["PENDING", "PROCESSING", "REVIEW"],
              },
              currency: "KES",
            },
            _sum: { amount: true },
          }),
        ]);

        const floatCheck = evaluateCoreviaTillFloat({
          balanceSubunits,
          walletLiabilitiesKsh: Number(
            walletLiabilities._sum.balance ?? 0,
          ),
          pendingPayoutsKsh: Number(
            pendingPayouts._sum.netAmount ?? 0,
          ),
          queuedTillSettlementsKsh: Number(
            queuedTill._sum.amount ?? 0,
          ),
          feeReserveKsh: feeReserve,
        });

        if (!floatCheck.ok) {
          return {
            skipped:
              floatCheck.reason ?? "insufficient_protected_float",
            availableKsh: floatCheck.availableKsh,
            requiredKsh: floatCheck.requiredKsh,
          };
        }

        if (dryRun) {
          return {
            dryRun: {
              outcome: "dry_run_ready" as const,
              reference: candidate.reference,
              amountKsh: amount,
              feeKsh: fee,
              netAmountKsh: netAmount,
              availableKsh: floatCheck.availableKsh,
              requiredKsh: floatCheck.requiredKsh,
            },
          };
        }

        const payoutReference = buildPaystackPayoutReference(candidate.reference);

        // Commit the deterministic reference before contacting Paystack.
        const claimed = await tx.withdrawal.updateMany({
          where: {
            id: candidate.id,
            status: "PENDING",
            payoutReference: null,
          },
          data: {
            status: "PROCESSING",
            processorStatus: "recipient_registration_pending",
            recipientCode: null,
            payoutReference,
            initiatedAt: new Date(),
          },
        });

        if (claimed.count !== 1) {
          return {
            skipped: "withdrawal_claim_lost" as const,
          };
        }

        return {
          claimed: {
            id: candidate.id,
            userId: candidate.userId,
            amount,
            fee,
            netAmount,
            reference: candidate.reference,
            phone,
            name: candidate.user.name,
            email: candidate.user.email,
            payoutReference,
          },
        };
      },
      {
        maxWait: 10000,
        timeout: 15000,
      },
    );

    if ("dryRun" in claimResult && claimResult.dryRun) {
      return NextResponse.json(claimResult.dryRun);
    }

    if (!("claimed" in claimResult) || claimResult.claimed == null) {
      return NextResponse.json(claimResult);
    }

    const withdrawal = claimResult.claimed;
    const payoutReference = withdrawal.payoutReference;

    // Register the recipient only after the database claim has committed.
    let recipientResponse: Response;
    let recipientPayload: PaystackPayload | null;

    try {
      recipientResponse = await fetch(
        "https://api.paystack.co/transferrecipient",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + secretKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "mobile_money",
            name: withdrawal.name,
            account_number: withdrawal.phone,
            bank_code: "MPESA",
            currency: "KES",
            email: withdrawal.email,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        },
      );

      recipientPayload = await recipientResponse
        .json()
        .catch(() => null) as PaystackPayload | null;
    } catch {
      await updateProcessorStatus(
        withdrawal.id,
        payoutReference,
        "recipient_registration_review",
      );

      return NextResponse.json({
        outcome: "recipient_registration_ambiguous_manual_review",
        reference: payoutReference,
      });
    }

    const recipientCode = recipientPayload?.data?.recipient_code;

    if (
      !recipientResponse.ok ||
      recipientPayload?.status !== true ||
      !recipientCode
    ) {
      await updateProcessorStatus(
        withdrawal.id,
        payoutReference,
        "recipient_registration_review",
      );

      return NextResponse.json({
        outcome: "recipient_registration_review",
        reference: payoutReference,
      });
    }

    // Persist the recipient before attempting to submit a transfer.
    const recipientSaved = await prisma.withdrawal.updateMany({
      where: {
        id: withdrawal.id,
        status: "PROCESSING",
        payoutReference,
      },
      data: {
        recipientCode,
        processorStatus: "recipient_registered",
      },
    });

    if (recipientSaved.count !== 1) {
      return NextResponse.json({
        outcome: "recipient_save_failed_transfer_not_submitted",
        reference: payoutReference,
      });
    }

    // Submit the transfer outside every Prisma transaction.
    let transferResponse: Response;
    let transferPayload: PaystackPayload | null;

    try {
      transferResponse = await fetch(
        "https://api.paystack.co/transfer",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + secretKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            source: "balance",
            amount: Math.round(withdrawal.netAmount * 100),
            recipient: recipientCode,
            reference: payoutReference,
            currency: "KES",
            reason: "Corevia Network member wallet withdrawal",
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(20000),
        },
      );

      transferPayload = await transferResponse
        .json()
        .catch(() => null) as PaystackPayload | null;
    } catch {
      await updateProcessorStatus(
        withdrawal.id,
        payoutReference,
        "submission_ambiguous",
      );

      return NextResponse.json({
        outcome: "provider_response_ambiguous_reconcile_by_reference",
        reference: payoutReference,
      });
    }

    // A duplicate reference or ambiguous response must never trigger a retry.
    if (
      !transferResponse.ok ||
      transferPayload?.status !== true ||
      !transferPayload.data?.reference
    ) {
      const providerMessage = String(
        transferPayload?.message ?? "",
      ).toLowerCase();

      const duplicateReference =
        providerMessage.includes("reference") &&
        (
          providerMessage.includes("already") ||
          providerMessage.includes("exist") ||
          providerMessage.includes("duplicate")
        );

      if (
        transferResponse.status >= 400 &&
        transferResponse.status < 500 &&
        transferPayload?.status === false &&
        !duplicateReference
      ) {
        const settlement = await prisma.$transaction(async (tx) => {
          return applyPaystackTransferOutcome(
            tx,
            {
              id: withdrawal.id,
              userId: withdrawal.userId,
              amount: withdrawal.amount,
              fee: withdrawal.fee,
              reference: withdrawal.reference,
            },
            "failed",
          );
        });

        return NextResponse.json({
          outcome: "provider_rejected",
          reference: payoutReference,
          refunded: settlement.refunded === true,
        });
      }

      await updateProcessorStatus(
        withdrawal.id,
        payoutReference,
        "submission_ambiguous",
      );

      return NextResponse.json({
        outcome: "provider_response_ambiguous_reconcile_by_reference",
        reference: payoutReference,
      });
    }

    // Verify the provider's response against the committed payout details.
    if (
      transferPayload.data.reference !== payoutReference ||
      Number(transferPayload.data.amount) !==
        Math.round(withdrawal.netAmount * 100) ||
      String(
        transferPayload.data.currency ?? "KES",
      ).toUpperCase() !== "KES"
    ) {
      await updateProcessorStatus(
        withdrawal.id,
        payoutReference,
        "provider_response_mismatch_review",
      );

      return NextResponse.json({
        outcome: "provider_response_mismatch_manual_review",
        reference: payoutReference,
      });
    }

    // Save provider acknowledgement. Reconciliation remains responsible
    // for confirming final success, failure, or reversal.
    const saved = await updateProcessorStatus(
      withdrawal.id,
      payoutReference,
      String(transferPayload.data.status ?? "pending"),
      transferPayload.data.transfer_code,
    );

    if (saved.count !== 1) {
      return NextResponse.json({
        outcome: "provider_acknowledged_database_update_requires_reconciliation",
        reference: payoutReference,
      });
    }

    return NextResponse.json({
      outcome: "submitted_pending_provider_confirmation",
      reference: payoutReference,
      amountKsh: withdrawal.netAmount,
    });
  } catch (error) {
    console.error(
      "Member withdrawal queue worker failed safely:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Withdrawal queue worker failed safely; unresolved transfers remain reserved for reconciliation.",
      },
      { status: 500 },
    );
  }
}
