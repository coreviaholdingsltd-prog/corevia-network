"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Proposal = {
  id: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  objective: string;
  audienceLocation: string;
  deliverables: string;
  budgetKsh: string | number;
  preferredDates: string | null;
  successMetrics: string;
  status: string;
  riskStatus: string;
  riskScore: number;
  riskSignals: string[] | null;
  riskCheckedAt: string | null;
  adminNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

const statuses = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "DECLINED"];

export default function CampaignDeskPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/business-campaigns", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load campaign proposals.");
      setError("");
      setProposals(data.proposals || []);
      setNotes(Object.fromEntries((data.proposals || []).map((item: Proposal) => [item.id, item.adminNotes || ""])));
      setStatus(Object.fromEntries((data.proposals || []).map((item: Proposal) => [item.id, item.status])));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load campaign proposals.");
    } finally {
      setLoading(false);
    }
  }, []);

  // This effect starts an asynchronous request; state updates occur only after its network response.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function save(id: string) {
    setSaving(id);
    setError("");
    try {
      const response = await fetch("/api/business-campaigns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: status[id], adminNotes: notes[id] || "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save review.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save review.");
    } finally {
      setSaving("");
    }
  }

  return (
    <main className="min-h-screen bg-[#fbf6ea] text-[#182744]">
      <header className="border-b border-[#182744]/10 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/business-campaigns" className="font-black">COREVIA / CAMPAIGN DESK</Link>
          <div className="flex items-center gap-3">
            <Link href="/business-campaigns/manage/deliveries" className="text-sm font-semibold underline">Delivery reviews</Link>
            <Link href="/business-campaigns/manage/payouts" className="text-sm font-semibold underline">Payout operations</Link>
            <button onClick={() => { setLoading(true); void load(); }} className="rounded-full border border-[#182744]/20 px-4 py-2 text-sm font-semibold">Refresh</button>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">Restricted staff workspace</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Business campaign proposals</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#182744]/70">Review submissions and record internal notes. Approval here means proposal review only; it does not verify received funds, publish paid work, allocate earnings or authorise payouts.</p>
        {error && <p role="alert" className="mt-6 rounded-xl bg-[#a52e3f]/10 p-4 text-sm font-semibold text-[#a52e3f]">{error}</p>}
        {loading ? <p className="mt-8">Loading proposals…</p> : proposals.length === 0 ? <p className="mt-8 rounded-2xl border border-[#182744]/10 bg-white p-6">No campaign proposals have been submitted yet.</p> : (
          <div className="mt-8 space-y-5">
            {proposals.map((proposal) => (
              <article key={proposal.id} className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#986b14]">{new Date(proposal.createdAt).toLocaleString()}</p>
                    <h2 className="mt-2 text-xl font-black">{proposal.businessName}</h2>
                    <p className="mt-1 text-sm text-[#182744]/70">{proposal.contactName} · <a className="underline" href={`mailto:${proposal.contactEmail}`}>{proposal.contactEmail}</a>{proposal.contactPhone ? ` · ${proposal.contactPhone}` : ""}</p>
                  </div>
                  <p className="rounded-full bg-[#174e86]/10 px-4 py-2 text-xs font-black">{proposal.status.replaceAll("_", " ")}</p>
                </div>
                <div className="mt-5 rounded-2xl border border-[#182744]/10 bg-[#fbf6ea] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-black">Automated content-risk screen</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${proposal.riskStatus === "CLEAR" ? "bg-[#176b4a]/10 text-[#176b4a]" : proposal.riskStatus === "QUARANTINED" ? "bg-[#a52e3f]/10 text-[#a52e3f]" : "bg-[#d7a62a]/15 text-[#805b0d]"}`}>{(proposal.riskStatus || "PENDING_SCREEN").replaceAll("_", " ")} · score {proposal.riskScore ?? 0}/100</span>
                  </div>
                  <p className="mt-2 text-xs text-[#182744]/65">This checks suspicious wording and submission patterns only. It does not verify business registration, identity, ownership, ability to pay or campaign funding.</p>
                  {proposal.riskSignals?.length ? <ul className="mt-2 flex flex-wrap gap-2">{proposal.riskSignals.map((signal) => <li key={signal} className="rounded-lg bg-white px-2 py-1 text-xs font-semibold">{signal.replaceAll("_", " ").toLowerCase()}</li>)}</ul> : <p className="mt-2 text-xs font-semibold text-[#176b4a]">No configured content-risk signals detected.</p>}
                </div>
                <div className="mt-5 grid gap-4 text-sm md:grid-cols-2">
                  <div><p className="font-bold">Proposed budget</p><p className="mt-1">KES {Number(proposal.budgetKsh).toLocaleString("en-KE", { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="font-bold">Preferred dates</p><p className="mt-1">{proposal.preferredDates || "Not specified"}</p></div>
                  <div><p className="font-bold">Objective</p><p className="mt-1 whitespace-pre-wrap text-[#182744]/75">{proposal.objective}</p></div>
                  <div><p className="font-bold">Audience / location</p><p className="mt-1 whitespace-pre-wrap text-[#182744]/75">{proposal.audienceLocation}</p></div>
                  <div><p className="font-bold">Deliverables</p><p className="mt-1 whitespace-pre-wrap text-[#182744]/75">{proposal.deliverables}</p></div>
                  <div><p className="font-bold">Success measures</p><p className="mt-1 whitespace-pre-wrap text-[#182744]/75">{proposal.successMetrics}</p></div>
                </div>
                <div className="mt-6 grid gap-4 border-t border-[#182744]/10 pt-5 md:grid-cols-[220px_1fr]">
                  <label className="text-sm font-bold">Review status
                    <select value={status[proposal.id] || proposal.status} onChange={(event) => setStatus((current) => ({ ...current, [proposal.id]: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-white px-3 py-3 font-normal">
                      {statuses.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-bold">Internal review notes
                    <textarea value={notes[proposal.id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [proposal.id]: event.target.value }))} maxLength={4000} rows={3} className="mt-2 w-full rounded-xl border border-[#182744]/20 px-3 py-3 font-normal" placeholder="Record scope questions, due diligence, or agreed next steps." />
                  </label>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#182744]/50">{proposal.reviewedBy ? `Last reviewed by ${proposal.reviewedBy}` : "Not yet reviewed"}</p>
                  <button onClick={() => void save(proposal.id)} disabled={saving === proposal.id} className="rounded-full bg-[#182744] px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{saving === proposal.id ? "Saving…" : "Save review"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
