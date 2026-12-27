"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Allocation = {
  id: string;
  proposalId: string;
  amountKsh: string | number;
  currency: string;
  status: string;
  processorStatus: string | null;
  beneficiaryPhone: string | null;
  recipientVerifiedAt: string | null;
  recipientVerifiedBy: string | null;
  releaseApprovedAt: string | null;
  releaseApprovedBy: string | null;
  payoutReference: string | null;
  providerTransferCode: string | null;
  lastError: string | null;
  createdAt: string;
  proposal: { businessName: string; status: string; riskStatus: string };
  contributor: { name: string | null; email: string };
  deliverySubmission: { title: string; status: string; reviewedBy: string | null; reviewedAt: string | null };
};

export default function CampaignPayoutOperationsPage() {
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [staffEmail, setStaffEmail] = useState("");
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [recipientEvidence, setRecipientEvidence] = useState<Record<string, string>>({});
  const [releaseEvidence, setReleaseEvidence] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/campaign-payouts/review", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load campaign payouts.");
      setAllocations(data.allocations || []);
      setStaffEmail(data.staffEmail || "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load campaign payouts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function submit(path: string, allocationId: string, body: Record<string, string>, success: string) {
    setSaving(allocationId);
    setError("");
    setMessage("");
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allocationId, ...body }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save campaign payout check.");
      setMessage(success);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save campaign payout check.");
    } finally {
      setSaving("");
    }
  }

  return (
    <main className="min-h-screen bg-[#fbf6ea] text-[#182744]">
      <header className="border-b border-[#182744]/10 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/business-campaigns/manage" className="font-black">COREVIA / CAMPAIGN DESK</Link>
          <div className="flex items-center gap-3">
            <Link href="/business-campaigns/manage/deliveries" className="text-sm font-semibold underline">Delivery reviews</Link>
            <button onClick={() => { setLoading(true); void load(); }} className="rounded-full border border-[#182744]/20 px-4 py-2 text-sm font-semibold">Refresh</button>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">Restricted staff workspace</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Campaign payout operations</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#182744]/70">
          Preview test mode only. Beneficiary verification requires independently checked ownership evidence.
          Release approval must be recorded by a third staff account, separate from the delivery reviewer and beneficiary verifier.
        </p>
        <p className="mt-2 text-xs text-[#182744]/60">{staffEmail ? `Authenticated staff: ${staffEmail}` : "Staff session not yet verified."}</p>
        {error && <p role="alert" className="mt-6 rounded-xl bg-[#a52e3f]/10 p-4 text-sm font-semibold text-[#a52e3f]">{error}</p>}
        {message && <p role="status" className="mt-6 rounded-xl bg-[#176b4a]/10 p-4 text-sm font-semibold text-[#176b4a]">{message}</p>}
        {loading ? <p className="mt-8">Loading campaign payouts…</p> : error ? null : allocations.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-[#182744]/10 bg-white p-6">No campaign payout allocations have been created yet.</p>
        ) : (
          <div className="mt-8 space-y-5">
            {allocations.map((item) => {
              const isHeld = item.status === "HELD" && !item.payoutReference;
              const canVerify = isHeld && !item.recipientVerifiedAt && item.deliverySubmission.status === "ACCEPTED";
              const canRelease = isHeld && !!item.recipientVerifiedAt && !item.releaseApprovedAt &&
                item.deliverySubmission.reviewedBy?.toLowerCase() !== staffEmail.toLowerCase() &&
                item.recipientVerifiedBy?.toLowerCase() !== staffEmail.toLowerCase();
              return (
                <article key={item.id} className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#986b14]">{item.proposal.businessName}</p>
                      <h2 className="mt-2 text-xl font-black">{item.deliverySubmission.title}</h2>
                      <p className="mt-1 text-sm text-[#182744]/70">{item.contributor.name || "Contributor"} · {item.contributor.email}</p>
                    </div>
                    <p className="rounded-full bg-[#174e86]/10 px-4 py-2 text-xs font-black">{item.status} · {item.processorStatus || "awaiting checks"}</p>
                  </div>
                  <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div><p className="font-bold">Amount</p><p className="mt-1">KES {Number(item.amountKsh).toLocaleString("en-KE", { minimumFractionDigits: 2 })}</p></div>
                    <div><p className="font-bold">Delivery reviewer</p><p className="mt-1">{item.deliverySubmission.reviewedBy || "Not recorded"}</p></div>
                    <div><p className="font-bold">Beneficiary verifier</p><p className="mt-1">{item.recipientVerifiedBy || "Pending"}</p></div>
                    <div><p className="font-bold">Release approver</p><p className="mt-1">{item.releaseApprovedBy || "Pending"}</p></div>
                  </div>
                  {item.lastError && <p className="mt-4 rounded-xl bg-[#a52e3f]/10 p-3 text-xs text-[#a52e3f]">{item.lastError}</p>}
                  {canVerify && (
                    <div className="mt-6 rounded-2xl bg-[#fbf6ea] p-4">
                      <h3 className="font-black">1. Verify beneficiary</h3>
                      <p className="mt-1 text-xs leading-5 text-[#182744]/70">Confirm directly with the contributor and retain a verifiable record of M-PESA number ownership. Paystack test mode will register and validate the destination.</p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <input value={names[item.id] || ""} onChange={(e) => setNames((v) => ({ ...v, [item.id]: e.target.value }))} placeholder="Beneficiary full name" className="rounded-xl border border-[#182744]/20 bg-white p-3 text-sm" />
                        <input value={phones[item.id] || ""} onChange={(e) => setPhones((v) => ({ ...v, [item.id]: e.target.value }))} placeholder="2547XXXXXXXX" className="rounded-xl border border-[#182744]/20 bg-white p-3 text-sm" />
                      </div>
                      <textarea value={recipientEvidence[item.id] || ""} onChange={(e) => setRecipientEvidence((v) => ({ ...v, [item.id]: e.target.value }))} rows={3} maxLength={2000} placeholder="Describe the independent ownership check and evidence reference (minimum 30 characters)." className="mt-3 w-full rounded-xl border border-[#182744]/20 bg-white p-3 text-sm" />
                      <button disabled={saving === item.id} onClick={() => void submit("/api/campaign-payouts/verify-recipient", item.id, { beneficiaryPhone: phones[item.id] || "", recipientName: names[item.id] || "", verificationEvidence: recipientEvidence[item.id] || "" }, "Beneficiary recipient registered and verified in Preview test mode. A different staff member must approve release.")} className="mt-3 rounded-full bg-[#174e86] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Verify and register recipient</button>
                    </div>
                  )}
                  {canRelease && (
                    <div className="mt-6 rounded-2xl bg-[#fbf6ea] p-4">
                      <h3 className="font-black">2. Independent release approval</h3>
                      <p className="mt-1 text-xs leading-5 text-[#182744]/70">This must be a third staff account. Recheck the verified funding, accepted delivery, approved budget and beneficiary evidence.</p>
                      <textarea value={releaseEvidence[item.id] || ""} onChange={(e) => setReleaseEvidence((v) => ({ ...v, [item.id]: e.target.value }))} rows={3} maxLength={2000} placeholder="Record the independent release checks and evidence reference (minimum 30 characters)." className="mt-3 w-full rounded-xl border border-[#182744]/20 bg-white p-3 text-sm" />
                      <button disabled={saving === item.id} onClick={() => void submit("/api/campaign-payouts/approve-release", item.id, { releaseApprovalEvidence: releaseEvidence[item.id] || "" }, "Independent release approval recorded. Preview worker will recheck all safeguards before test submission.")} className="mt-3 rounded-full bg-[#176b4a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Approve test payout release</button>
                    </div>
                  )}
                  {!isHeld && <p className="mt-5 text-xs text-[#182744]/60">Provider reference: {item.payoutReference || "Not assigned"} · Provider transfer code: {item.providerTransferCode || "Not assigned"}</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
