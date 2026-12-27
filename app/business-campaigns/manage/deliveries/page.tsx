"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Delivery = {
  id: string;
  title: string;
  description: string;
  evidenceUrls: string[];
  status: string;
  submittedAt: string;
  proposal: { businessName: string; status: string; riskStatus: string };
  contributor: { name: string | null; email: string };
  assignment: { amountKsh: string | number; currency: string; status: string } | null;
};

export default function CampaignDeliveryReviewPage() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/campaign-deliveries/review", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load delivery reviews.");
      setDeliveries(data.deliveries || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load delivery reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function review(deliveryId: string, decision: "ACCEPT" | "REJECT") {
    setSaving(deliveryId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/campaign-deliveries/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryId, decision, reviewNotes: notes[deliveryId] || "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save delivery review.");
      setMessage(decision === "ACCEPT"
        ? "Delivery accepted. A HELD campaign payout allocation has been created; no transfer was released."
        : "Delivery rejected. No payout allocation was created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save delivery review.");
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
            <Link href="/business-campaigns/manage" className="text-sm font-semibold underline">Proposals</Link>
            <button onClick={() => { setLoading(true); void load(); }} className="rounded-full border border-[#182744]/20 px-4 py-2 text-sm font-semibold">Refresh</button>
          </div>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">Restricted staff workspace</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Campaign delivery review</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#182744]/70">
          Review submitted evidence against the agreed assignment. Acceptance creates a held payout record only.
          Recipient verification and separate release approval are still required before any transfer.
        </p>
        {error && <p role="alert" className="mt-6 rounded-xl bg-[#a52e3f]/10 p-4 text-sm font-semibold text-[#a52e3f]">{error}</p>}
        {message && <p role="status" className="mt-6 rounded-xl bg-[#176b4a]/10 p-4 text-sm font-semibold text-[#176b4a]">{message}</p>}
        {loading ? <p className="mt-8">Loading delivery submissions…</p> : deliveries.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-[#182744]/10 bg-white p-6">No delivery submissions are waiting for review.</p>
        ) : (
          <div className="mt-8 space-y-5">
            {deliveries.map((delivery) => (
              <article key={delivery.id} className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#986b14]">{delivery.proposal.businessName}</p>
                    <h2 className="mt-2 text-xl font-black">{delivery.title}</h2>
                    <p className="mt-1 text-sm text-[#182744]/70">
                      {delivery.contributor.name || "Contributor"} · {delivery.contributor.email} · Submitted {new Date(delivery.submittedAt).toLocaleString()}
                    </p>
                  </div>
                  <p className="rounded-full bg-[#174e86]/10 px-4 py-2 text-xs font-black">{delivery.status.replaceAll("_", " ")}</p>
                </div>
                <div className="mt-5 grid gap-4 text-sm md:grid-cols-3">
                  <div><p className="font-bold">Assignment amount</p><p className="mt-1">KES {Number(delivery.assignment?.amountKsh || 0).toLocaleString("en-KE", { minimumFractionDigits: 2 })}</p></div>
                  <div><p className="font-bold">Campaign status</p><p className="mt-1">{delivery.proposal.status}</p></div>
                  <div><p className="font-bold">Risk screen</p><p className="mt-1">{delivery.proposal.riskStatus}</p></div>
                </div>
                <div className="mt-5 rounded-2xl bg-[#fbf6ea] p-4">
                  <p className="font-bold text-sm">Delivery summary</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#182744]/80">{delivery.description}</p>
                  <p className="mt-4 font-bold text-sm">Evidence links</p>
                  <ul className="mt-2 space-y-2">
                    {delivery.evidenceUrls.map((url) => (
                      <li key={url}><a href={url} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold underline">{url}</a></li>
                    ))}
                  </ul>
                </div>
                <label className="mt-5 block text-sm font-bold">
                  Review notes
                  <textarea
                    value={notes[delivery.id] || ""}
                    onChange={(event) => setNotes((current) => ({ ...current, [delivery.id]: event.target.value }))}
                    maxLength={4000}
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-[#182744]/20 p-3 font-normal"
                    placeholder="Record the evidence checked and reason for your decision."
                  />
                </label>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button disabled={saving === delivery.id} onClick={() => void review(delivery.id, "ACCEPT")} className="rounded-full bg-[#176b4a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Accept delivery</button>
                  <button disabled={saving === delivery.id} onClick={() => void review(delivery.id, "REJECT")} className="rounded-full border border-[#a52e3f]/40 px-5 py-3 text-sm font-bold text-[#a52e3f] disabled:opacity-50">Reject delivery</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
