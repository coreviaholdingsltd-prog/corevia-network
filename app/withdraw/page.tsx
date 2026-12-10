"use client";

import { WithdrawalPanel } from "@/components/wallet/withdrawal-panel";

export default function Withdraw() {
  return (
    <main className="min-h-screen bg-[#f7f5ef] p-6 text-[#12352c]">
      <div className="mx-auto max-w-3xl">
        <WithdrawalPanel />
        <a
          href="/dashboard"
          className="mt-6 block text-center text-sm font-semibold underline"
        >
          Back to Dashboard
        </a>
      </div>
    </main>
  );
}
