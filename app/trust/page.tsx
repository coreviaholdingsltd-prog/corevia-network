import Link from "next/link";

const controls = [
  {
    title: "Account and access controls",
    detail:
      "Member information and wallet actions are served through authenticated application routes. Sign-in credentials and one-time codes should never be shared with another person, including anyone claiming to be Corevia support.",
  },
  {
    title: "Payment confirmation before credit",
    detail:
      "Wallet deposits are designed to be credited only after the payment provider's verification is checked against the expected payment reference, account, amount and currency. Repeated callbacks are guarded against duplicate crediting.",
  },
  {
    title: "Withdrawal safeguards",
    detail:
      "Withdrawal requests are subject to account, beneficiary, balance and amount checks. Provider responses that are missing, ambiguous or inconsistent are held for reconciliation rather than treated as successful payments.",
  },
  {
    title: "Content and opportunity screening",
    detail:
      "Automated screening flags suspicious submissions, credential requests, high-pressure payment language and guaranteed-return claims. Screening is a triage control, not proof that a person or opportunity is legitimate.",
  },
  {
    title: "Privacy-conscious defaults",
    detail:
      "Portfolio visibility controls are designed to limit unnecessary exposure of member information. Members should still avoid publishing passwords, identity documents or sensitive personal details in public content.",
  },
  {
    title: "Release quality checks",
    detail:
      "The current production release passed the repository's 15-step quality gate, including database migration checks, payment-safety regression tests, trust-screening tests, privacy tests, lint and production build.",
  },
];

const principles = [
  ["No guaranteed returns", "Corevia does not promise profits, interest, fixed earnings or risk-free investment returns."],
  ["No pressure to pay", "Do not send money to personal numbers or private accounts to unlock jobs, withdrawals or investment access."],
  ["Verify opportunities", "Review who is offering an opportunity, its terms, costs, risks and the legal entity responsible before participating."],
  ["Keep evidence", "Retain official receipts, transaction references and written terms. Report discrepancies promptly through official channels."],
];

export default function TrustCenterPage() {
  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#12352c]">
      <header className="border-b border-[#12352c]/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Link href="/" className="text-lg font-bold tracking-wide">COREVIA RISE</Link>
          <nav aria-label="Trust centre navigation" className="flex flex-wrap items-center gap-3 text-sm font-semibold">
            <Link href="/" className="rounded-full border border-[#12352c]/15 px-4 py-2">Home</Link>
            <Link href="/academy" className="rounded-full border border-[#12352c]/15 px-4 py-2">Academy</Link>
            <Link href="/register" className="rounded-full bg-[#12352c] px-4 py-2 text-white">Join Corevia Rise</Link>
          </nav>
        </div>
      </header>

      <section className="bg-[#12352c] text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-[#d6bb7e]">COREVIA HOLDINGS LTD · PUBLIC INFORMATION</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold leading-tight sm:text-6xl">Trust is earned through clear information and accountable systems.</h1>
          <p className="mt-6 max-w-3xl text-base leading-8 text-white/75 sm:text-lg">
            This centre explains the safeguards, limitations and contact routes for Corevia Rise. We would rather state what is checked, what remains under review and what we cannot promise than make claims of perfect safety.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#safeguards" className="rounded-full bg-[#d6bb7e] px-6 py-3 font-bold text-[#12352c]">Review safeguards</a>
            <a href="mailto:coreviaholdingsltd@gmail.com?subject=Corevia%20investor%20or%20partnership%20enquiry" className="rounded-full border border-white/30 px-6 py-3 font-semibold text-white">Investor and partner enquiries</a>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-5 py-12 md:grid-cols-3">
        <article className="rounded-2xl border border-[#12352c]/10 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9a7938]">Our commitment</p>
          <h2 className="mt-3 text-xl font-bold">Clarity over hype</h2>
          <p className="mt-3 text-sm leading-7 text-[#12352c]/70">We aim to explain how features work, identify material limitations and avoid misleading income or investment claims.</p>
        </article>
        <article className="rounded-2xl border border-[#12352c]/10 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9a7938]">Member protection</p>
          <h2 className="mt-3 text-xl font-bold">Safer participation</h2>
          <p className="mt-3 text-sm leading-7 text-[#12352c]/70">Use official platform flows, protect your credentials, verify counterparties and keep records of payments and agreements.</p>
        </article>
        <article className="rounded-2xl border border-[#12352c]/10 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9a7938]">Investor relations</p>
          <h2 className="mt-3 text-xl font-bold">Evidence before promises</h2>
          <p className="mt-3 text-sm leading-7 text-[#12352c]/70">Investor discussions should be based on verified company documents, financial records, risk disclosures and agreed terms—not projected returns presented as facts.</p>
        </article>
      </section>

      <section id="safeguards" className="mx-auto max-w-6xl px-5 py-10">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#9a7938]">Platform safeguards</p>
          <h2 className="mt-3 text-3xl font-bold">Controls built into the experience</h2>
          <p className="mt-4 leading-7 text-[#12352c]/70">These are engineering and operational controls, not a guarantee that fraud, outages, payment delays or unauthorised activity can never occur.</p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {controls.map((item, index) => (
            <article key={item.title} className="rounded-2xl border border-[#12352c]/10 bg-white p-6">
              <p className="text-xs font-bold text-[#9a7938]">CONTROL 0{index + 1}</p>
              <h3 className="mt-2 text-lg font-bold">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#12352c]/70">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-[#12352c]/10 bg-white/70">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#9a7938]">Important for every member</p>
          <h2 className="mt-3 text-3xl font-bold">Four rules that protect the community</h2>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {principles.map(([title, detail], index) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#12352c] text-sm font-bold text-white">{index + 1}</span>
                <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-6 text-[#12352c]/70">{detail}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="rounded-3xl bg-[#12352c] p-7 text-white sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#d6bb7e]">Investor and partnership information</p>
          <h2 className="mt-3 text-3xl font-bold">Interested in building with Corevia?</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/75">
            Contact the company for an information discussion. Any investment proposal, if made, must be supported by formal company documents, verified financial information, written risk disclosures and applicable legal and regulatory review. This website is not an offer to sell securities or a solicitation to invest.
          </p>
          <a href="mailto:coreviaholdingsltd@gmail.com?subject=Corevia%20investor%20or%20partnership%20enquiry" className="mt-6 inline-flex rounded-full bg-[#d6bb7e] px-6 py-3 font-bold text-[#12352c]">Contact the company</a>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <div className="rounded-2xl border border-amber-700/20 bg-amber-50 p-6 text-sm leading-7 text-amber-950">
          <h2 className="font-bold">Important risk and status notice</h2>
          <p className="mt-2">No digital platform is risk-free. Members may experience service interruptions, delayed or failed payments, account compromise, disputes or losses arising from third-party opportunities. A successful software build and automated test suite do not replace independent penetration testing, live end-to-end payment verification, financial reconciliation, backup restoration testing or legal and regulatory review.</p>
          <p className="mt-2">Corevia Rise Academy is a learning platform; its course-completion certificates should not be represented as government accreditation, a university award or a professional licence unless separately verified and authorised.</p>
          <p className="mt-2">Never invest money you cannot afford to lose, and do not rely on statements of guaranteed returns. Seek independent advice before making a financial or investment decision.</p>
        </div>
      </section>

      <footer className="border-t border-[#12352c]/10 bg-white px-5 py-8 text-center text-sm text-[#12352c]/65">
        <p className="font-semibold">COREVIA HOLDINGS LTD</p>
        <p className="mt-1">Building Trust Through Excellence.</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-2"><Link href="/" className="underline underline-offset-4">Corevia Rise home</Link><Link href="/privacy" className="underline underline-offset-4">Privacy</Link><Link href="/terms" className="underline underline-offset-4">Terms</Link><Link href="/contact" className="underline underline-offset-4">Official contact</Link></p>
      </footer>
    </main>
  );
}
