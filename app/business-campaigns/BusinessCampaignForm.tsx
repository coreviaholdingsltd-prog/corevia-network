"use client";

import { FormEvent, useState } from "react";

type Submission = { submitted?: boolean; reference?: string; message?: string; error?: string };

const fields = [
  { name: "businessName", label: "Business or organisation name", type: "text", required: true },
  { name: "contactName", label: "Contact person", type: "text", required: true },
  { name: "contactEmail", label: "Business contact email", type: "email", required: true },
  { name: "contactPhone", label: "Phone number (optional)", type: "tel", required: false },
  { name: "budgetKsh", label: "Total proposed campaign budget (KES)", type: "number", required: true },
  { name: "preferredDates", label: "Preferred campaign dates (optional)", type: "text", required: false },
] as const;

export default function BusinessCampaignForm() {
  const [result, setResult] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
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
        <p className="mt-3 leading-7 text-[#182744]/70">Share the business objective and proposed budget. Corevia will review the proposal and contact you. Submitting this form does not publish a campaign or create a payment obligation.</p>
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
                step={field.name === "budgetKsh" ? "0.01" : undefined}
                maxLength={field.type === "text" ? 240 : undefined}
                className="mt-2 w-full rounded-xl border border-[#182744]/20 bg-[#fbf6ea]/40 px-4 py-3 font-normal outline-none focus:border-[#174e86]"
              />
            </label>
          ))}
        </div>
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
