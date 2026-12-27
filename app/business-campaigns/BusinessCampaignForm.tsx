"use client";

import { FormEvent, useMemo, useState } from "react";

type Submission = { submitted?: boolean; reference?: string; message?: string; error?: string; pricing?: { serviceTier: string; serviceFeePercent: number; contributorBudgetKsh: number; serviceFeeKsh: number; totalAmountKsh: number; currency: string } };

type ServiceTier = "STARTER" | "PREMIUM" | "ENTERPRISE";
type TierOption = { id: ServiceTier; name: string; rate: number; label: string; benefits: readonly string[]; recommended?: boolean };

const tiers: TierOption[] = [
  { id: "STARTER", name: "Starter", rate: 10, label: "Essential support", benefits: ["Campaign listing and basic setup", "Standard content-risk screening", "Basic progress tracking", "Standard support"] },
  { id: "PREMIUM", name: "Premium", rate: 15, label: "Enhanced support", benefits: ["Everything in Starter", "Enhanced campaign presentation", "Priority review and support", "Detailed progress reporting", "Additional campaign guidance"], recommended: true },
  { id: "ENTERPRISE", name: "Enterprise", rate: 20, label: "Advanced business support", benefits: ["Everything in Premium", "Dedicated campaign coordination", "Tailored campaign planning", "Advanced reporting and performance reviews", "Priority coordination for larger campaigns"] },
] as const;
const formatKsh = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 }).format(value);

const fields = [
  { name: "businessName", label: "Business or organisation name", type: "text", required: true },
  { name: "contactName", label: "Contact person", type: "text", required: true },
  { name: "contactEmail", label: "Business contact email", type: "email", required: true },
  { name: "contactPhone", label: "Phone number (optional)", type: "tel", required: false },
  { name: "budgetKsh", label: "Total campaign amount paid to Corevia (KES)", type: "number", required: true },
  { name: "preferredDates", label: "Preferred campaign dates (optional)", type: "text", required: false },
] as const;

export default function BusinessCampaignForm() {
  const [result, setResult] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);
  const [serviceTier, setServiceTier] = useState<"STARTER" | "PREMIUM" | "ENTERPRISE">("PREMIUM");
  const [budget, setBudget] = useState("10000");
  const selectedTier = tiers.find((tier) => tier.id === serviceTier)!;
  const pricing = useMemo(() => { const totalAmountKsh = Math.max(0, Number(budget) || 0); const serviceFeeKsh = Math.round((totalAmountKsh * selectedTier.rate / 100 + Number.EPSILON) * 100) / 100; const contributorBudgetKsh = Math.round((totalAmountKsh - serviceFeeKsh + Number.EPSILON) * 100) / 100; return { contributorBudgetKsh, serviceFeeKsh, totalAmountKsh }; }, [budget, selectedTier.rate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = { ...Object.fromEntries(form.entries()), serviceTier };
    try {
      const response = await fetch("/api/business-campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json() as Submission;
      if (!response.ok) throw new Error(data.error || "Submission failed.");
      setResult(data);
      if (data.submitted) formElement.reset();
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="proposal-form" className="mx-auto max-w-4xl px-5 py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">Start a conversation</p>
        <h2 className="mt-3 text-3xl font-black">Submit a business campaign brief.</h2>
        <p className="mt-3 leading-7 text-[#182744]/70">Share the total campaign amount you intend to pay, then choose the service package. Corevia’s fee is deducted from that amount and the remainder funds contributor work. Submitting this form does not publish a campaign or create a payment obligation.</p>
      </div>
      <form onSubmit={submit} className="mt-8 rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.name} className="block text-sm font-semibold">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                required={field.required}
                min={field.name === "budgetKsh" ? "1" : undefined}
                max={field.name === "budgetKsh" ? "100000000" : undefined}
                value={field.name === "budgetKsh" ? budget : undefined}
                onChange={field.name === "budgetKsh" ? (event) => setBudget(event.target.value) : undefined}
                step={field.name === "budgetKsh" ? "0.01" : undefined}
                maxLength={field.type === "text" ? 240 : undefined}
                className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]"
              />
            </label>
          ))}
        </div>
        <section className="mt-7" aria-labelledby="service-tier-heading">
          <div><p className="text-xs font-black uppercase tracking-[.18em] text-[#986b14]">Choose your service level</p><h3 id="service-tier-heading" className="mt-2 text-2xl font-black">Select a Corevia package</h3><p className="mt-2 text-sm leading-6 text-[#182744]/65">The package rate is deducted from the total campaign amount paid to Corevia. The remainder is reserved for contributor work.</p></div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">{tiers.map((tier) => <label key={tier.id} className={`relative cursor-pointer rounded-2xl border p-4 ${serviceTier === tier.id ? "border-[#176b4a] bg-[#176b4a]/5 ring-2 ring-[#176b4a]/20" : "border-[#182744]/15 bg-white"}`}><input type="radio" name="serviceTier" value={tier.id} checked={serviceTier === tier.id} onChange={() => setServiceTier(tier.id)} className="sr-only" /><div className="flex items-start justify-between gap-2"><span className="font-black">{tier.name}</span>{tier.recommended && <span className="rounded-full bg-[#176b4a] px-2 py-1 text-[10px] font-bold text-white">RECOMMENDED</span>}</div><p className="mt-2 text-3xl font-black">{tier.rate}%</p><p className="text-xs font-semibold text-[#986b14]">{tier.label}</p><ul className="mt-3 space-y-2 text-xs leading-5 text-[#182744]/70">{tier.benefits.map((benefit) => <li key={benefit}>✓ {benefit}</li>)}</ul></label>)}</div>
          <div className="mt-4 rounded-2xl bg-[#182744] p-5 text-white"><p className="text-sm font-bold text-[#f4d982]">Your estimated payment split</p><div className="mt-3 grid grid-cols-2 gap-3 text-sm"><span className="text-white/70">Contributor pool ({100 - selectedTier.rate}%)</span><strong className="text-right">{formatKsh(pricing.contributorBudgetKsh)}</strong><span className="text-white/70">Corevia company fee ({selectedTier.rate}%)</span><strong className="text-right">{formatKsh(pricing.serviceFeeKsh)}</strong></div><div className="mt-4 border-t border-white/20 pt-4"><div className="flex items-center justify-between gap-3"><span className="font-bold">Estimated client total</span><strong className="text-2xl">{formatKsh(pricing.totalAmountKsh)}</strong></div></div><p className="mt-3 text-xs leading-5 text-white/60">This is a proposal estimate, not a charge. When payment clears, Corevia’s fee is allocated immediately and the balance is reserved for contributors. Final terms require your approval before payment.</p></div>
        </section>
        <label className="mt-5 block text-sm font-semibold">Campaign objective
          <textarea name="objective" required minLength={20} maxLength={3000} rows={3} className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]" placeholder="What business result are you trying to achieve?" />
        </label>
        <label className="mt-5 block text-sm font-semibold">Target audience or location
          <textarea name="audienceLocation" required minLength={2} maxLength={500} rows={2} className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]" placeholder="Who should the campaign reach, and where?" />
        </label>
        <label className="mt-5 block text-sm font-semibold">Expected deliverables
          <textarea name="deliverables" required minLength={10} maxLength={3000} rows={3} className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]" placeholder="Describe the actual work contributors would complete." />
        </label>
        <label className="mt-5 block text-sm font-semibold">How will success be measured?
          <textarea name="successMetrics" required minLength={10} maxLength={2000} rows={2} className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]" placeholder="List the evidence or metrics used to accept the work." />
        </label>
        <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
          <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <button type="submit" disabled={busy} className="mt-7 rounded-full bg-[#182744] px-7 py-3.5 font-bold text-white disabled:opacity-60">
          {busy ? "Submitting…" : "Submit campaign proposal"}
        </button>
        {result?.error && <p role="alert" className="mt-4 text-sm font-semibold text-[#a52e3f]">{result.error}</p>}
        {result?.submitted && <div role="status" className="mt-4 rounded-2xl bg-[#176b4a]/10 p-4 text-sm text-[#176b4a]">
          <p className="font-bold">{result.message}</p>
          {result.reference && <p className="mt-1">Proposal reference: {result.reference}</p>}
        </div>}
        <p className="mt-5 text-xs leading-5 text-[#182744]/55">Your proposal is used to assess the campaign request and contact you. No campaign is advertised as paid work until terms are agreed and customer funding is independently verified. No payouts are triggered by this form.</p>
      </form>
    </section>
  );
}
