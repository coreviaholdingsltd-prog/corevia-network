"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Proposal = {
  id: string;
  businessName: string;
  status: string;
  riskStatus: string;
  budgetKsh: string | number;
  serviceFeeKsh: string | number;
  totalAmountKsh: string | number;
  createdAt: string;
  fundingPayments: Array<{ status: string; providerReference: string; paidAt: string | null; verifiedAt: string | null }>;
};

const ksh = (value: string | number) => new Intl.NumberFormat("en-KE", {
  style: "currency", currency: "KES", maximumFractionDigits: 2,
}).format(Number(value));

export default function CampaignFundingPanel() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/business-campaigns/mine", { cache: "no-store" });
    const data = await response.json();
    if (response.status === 401) { setSignedIn(false); return; }
    if (!response.ok) throw new Error(data.error || "Unable to load your campaigns.");
    setSignedIn(true);
    setProposals(data.proposals || []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/business-campaigns/mine", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (response.status === 401) return { signedIn: false as const, proposals: [] as Proposal[] };
        if (!response.ok) throw new Error(data.error || "Unable to load your campaigns.");
        return { signedIn: true as const, proposals: (data.proposals || []) as Proposal[] };
      })
      .then((result) => {
        if (cancelled) return;
        setSignedIn(result.signedIn);
        setProposals(result.proposals);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load your campaigns.");
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("funding");
    if (!reference) return;
    let cancelled = false;
    void (async () => {
      setBusy(reference);
      setMessage("Checking the payment directly with Paystack…");
      try {
        const response = await fetch("/api/business-campaigns/funding/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Payment verification is not yet complete.");
        if (!cancelled) setMessage("Campaign funding has been verified. The existing campaign automation will now evaluate its next eligible step.");
        if (!cancelled) await load();
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to verify this payment.");
      } finally {
        if (!cancelled) setBusy("");
        const url = new URL(window.location.href);
        url.searchParams.delete("funding");
        window.history.replaceState({}, "", url.toString());
      }
    })();
    return () => { cancelled = true; };
  }, [load]);

  async function verifyFunding(reference: string) {
    setBusy(reference);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/business-campaigns/funding/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Payment is not yet verified.");
      setMessage("Campaign funding is verified. Existing campaign automation will evaluate its next eligible step.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify this payment.");
    } finally {
      setBusy("");
    }
  }

  async function fund(proposalId: string) {
    setBusy(proposalId);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/business-campaigns/funding/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to start campaign funding.");
      if (!data.authorization_url) throw new Error("Paystack did not return a checkout link.");
      window.location.assign(data.authorization_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start campaign funding.");
      setBusy("");
      await load().catch(() => undefined);
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-5 pb-14">
      <div className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">Member campaign area</p>
        <h2 className="mt-2 text-2xl font-black">Your business campaigns</h2>
        <p className="mt-2 text-sm leading-6 text-[#182744]/65">Sign in with the same Corevia account and contact email used when submitting the proposal. Only approved, risk-cleared proposals can proceed to the verified Paystack checkout.</p>
        {signedIn === false && <p className="mt-5 text-sm"> <Link className="font-bold underline" href="/login">Sign in to view and fund your campaigns</Link>.</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#a52e3f]/10 p-3 text-sm font-semibold text-[#a52e3f]">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-xl bg-[#176b4a]/10 p-3 text-sm font-semibold text-[#176b4a]">{message}</p>}
        {signedIn && proposals.length === 0 && <p className="mt-5 text-sm text-[#182744]/65">No account-linked campaign proposals were found. Sign in before submitting a new proposal so it can be linked to your account.</p>}
        {signedIn && proposals.length > 0 && <div className="mt-5 space-y-4">
          {proposals.map((proposal) => {
            const funding = proposal.fundingPayments[0];
            const eligible = proposal.status === "APPROVED" && proposal.riskStatus === "CLEAR" && (!funding || funding.status === "FAILED");
            return (
              <article key={proposal.id} className="rounded-2xl border border-[#182744]/10 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{proposal.businessName}</h3>
                    <p className="mt-1 text-xs text-[#182744]/60">Proposal {proposal.id}</p>
                  </div>
                  <p className="rounded-full bg-[#182744]/5 px-3 py-1 text-xs font-bold">{proposal.status.replaceAll("_", " ")}</p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <span className="text-[#182744]/60">Total campaign payment</span><strong className="text-right">{ksh(proposal.totalAmountKsh)}</strong>
                  <span className="text-[#182744]/60">Contributor pool</span><strong className="text-right">{ksh(Number(proposal.totalAmountKsh) - Number(proposal.serviceFeeKsh))}</strong>
                  <span className="text-[#182744]/60">Corevia company fee</span><strong className="text-right">{ksh(proposal.serviceFeeKsh)}</strong>
                  <span className="font-bold">Total</span><strong className="text-right">{ksh(proposal.totalAmountKsh)}</strong>
                </div>
                {funding && <p className="mt-3 text-xs font-semibold">Funding: {funding.status}{funding.verifiedAt ? " · verified" : ""} · Reference {funding.providerReference}</p>}
                {eligible && <button type="button" onClick={() => void fund(proposal.id)} disabled={busy === proposal.id || Boolean(busy)} className="mt-4 rounded-full bg-[#182744] px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{busy === proposal.id ? "Opening secure checkout…" : "Fund approved campaign"}</button>}
                {!eligible && !funding && <p className="mt-3 text-xs text-[#182744]/60">Funding becomes available after approval and risk clearance.</p>}
                {funding?.status === "PENDING" && <div className="mt-3">
                  <p className="text-xs text-[#805b0d]">A payment is pending. Verify its status before attempting another checkout.</p>
                  <button type="button" onClick={() => void verifyFunding(funding.providerReference)} disabled={Boolean(busy)} className="mt-2 rounded-full border border-[#182744]/20 px-4 py-2 text-xs font-bold disabled:opacity-60">{busy === funding.providerReference ? "Checking…" : "Verify pending payment"}</button>
                </div>}
              </article>
            );
          })}
        </div>}
        {busy && busy !== "" && <p className="mt-3 text-xs text-[#182744]/55">Please keep this page open while the payment status is checked.</p>}
      </div>
    </section>
  );
}
