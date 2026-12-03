import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Business Campaigns | Corevia Rise",
  description: "Partner with Corevia Rise to plan transparent, customer-funded campaigns and verified contributor work.",
};

const stages = [
  ["01", "Submit a campaign brief", "Tell us the business objective, audience, deliverables, schedule and total budget."],
  ["02", "Review and agree terms", "Corevia reviews the business, campaign scope, contributor criteria, budget split, fees and evidence requirements."],
  ["03", "Confirm campaign funding", "A campaign is not published or offered as paid work until the agreed customer funds have been received and verified."],
  ["04", "Deliver and verify", "Approved contributors complete the stated work and submit evidence against the agreed acceptance criteria."],
  ["05", "Reconcile the revenue", "The contributor share and Corevia platform fee are calculated from cleared campaign revenue under the signed terms."],
];

export default function BusinessCampaignsPage() {
  const subject = encodeURIComponent("Corevia Rise — Business Campaign Proposal");
  const body = encodeURIComponent(
    "Business name:\nContact person:\nBusiness email and phone:\nCampaign objective:\nTarget audience/location:\nDeliverables required:\nEstimated total budget (KES):\nPreferred campaign dates:\nHow results will be measured:\n"
  );

  return (
    <main className="min-h-screen bg-[#fbf6ea] text-[#182744]">
      <header className="border-b border-[#182744]/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/earn" className="text-lg font-black">COREVIA RISE <span className="text-[#d7a62a]">/ BUSINESS</span></Link>
          <Link href="/earn" className="rounded-full border border-[#182744]/20 px-4 py-2 text-sm font-semibold">Back to Corevia Earn</Link>
        </div>
      </header>

      <section className="bg-gradient-to-br from-[#182744] via-[#174e86] to-[#176b4a] text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <p className="text-xs font-black uppercase tracking-[.24em] text-[#f4d982]">For businesses and organisations</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight sm:text-6xl">Turn your business goals into paid opportunities.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">Bring Corevia a real business objective. We help shape a clear campaign brief, connect suitable contributors and measure agreed deliverables. Your campaign budget funds the work and Corevia earns a disclosed service fee.</p>
          <a href={`mailto:coreviaholdingsltd@gmail.com?subject=${subject}&body=${body}`} className="mt-8 inline-flex rounded-full bg-[#f4d982] px-7 py-3.5 font-bold text-[#182744]">Propose a business campaign</a>
          <p className="mt-4 text-xs text-white/60">Submitting an enquiry is free and does not commit you to a campaign.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#986b14]">How it works</p>
          <h2 className="mt-3 text-3xl font-black">Customer-funded from the beginning.</h2>
          <p className="mt-4 leading-7 text-[#182744]/70">Corevia does not finance campaign rewards from member deposits or its own operating cash. The business budget, contributor compensation and Corevia fee are agreed transparently before launch.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {stages.map(([number, title, description]) => (
            <article key={number} className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm">
              <p className="text-sm font-black tracking-[.18em] text-[#986b14]">{number} / CAMPAIGN</p>
              <h3 className="mt-3 text-xl font-extrabold">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-[#182744]/70">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-[#182744]/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-black">What makes a campaign eligible?</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-[#182744]/75">
              <li>✓ A genuine business, organisation or verified customer.</li>
              <li>✓ A defined objective, scope, budget and delivery deadline.</li>
              <li>✓ Clear contributor compensation and Corevia service fee.</li>
              <li>✓ Measurable acceptance criteria and evidence of completion.</li>
              <li>✓ Funding verified before any paid opportunity is advertised.</li>
            </ul>
          </div>
          <div className="rounded-3xl bg-[#182744] p-7 text-white">
            <h2 className="text-2xl font-black">Important safeguards</h2>
            <p className="mt-4 text-sm leading-7 text-white/75">No recruitment rewards, joining fees, guaranteed income or unfunded campaign promises. No contributor payout is initiated by this enquiry page. Payment collection, reconciliation and payout automation will only be enabled after the legal, operational and payment controls are approved and tested.</p>
            <a href={`mailto:coreviaholdingsltd@gmail.com?subject=${subject}&body=${body}`} className="mt-6 inline-flex rounded-full bg-[#f4d982] px-6 py-3 font-bold text-[#182744]">Contact Corevia business team</a>
          </div>
        </div>
      </section>

      <footer className="px-5 py-8 text-center text-sm text-[#182744]/60">
        <p className="font-semibold">COREVIA HOLDINGS LTD</p>
        <p className="mt-1">Building Trust Through Excellence.</p>
      </footer>
    </main>
  );
}
