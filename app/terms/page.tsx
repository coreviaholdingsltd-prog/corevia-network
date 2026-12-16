import Link from "next/link";

const rules = [
  ["Eligibility and accounts", "You must provide accurate information, keep your sign-in credentials confidential and use only accounts you are authorised to operate. If you are under 18, do not register or use features that collect your personal data unless the required parent or guardian consent and child-protection safeguards have been arranged with Corevia."],
  ["Permitted use", "Use the platform lawfully and respectfully. Do not impersonate another person, manipulate referrals, interfere with platform security, upload unlawful or misleading content, misuse another member's information, or submit fraudulent payment or opportunity claims."],
  ["Learning and certificates", "Academy courses provide learning content and, where stated, a Corevia course-completion certificate after the applicable requirements are met. Unless separately verified and authorised, a Corevia certificate is not a government-accredited qualification, university award, professional licence or guarantee of admission or employment."],
  ["Missions, portfolios and content", "You are responsible for the material you submit and must have the rights and permissions needed to use it. Mission evidence may be stored locally in your browser and may not automatically be uploaded or synchronised to your account. Keep your original files and avoid publishing sensitive personal information."],
  ["Gigs and opportunities", "Listings may be submitted for review and only approved listings may appear. A listing is not a guarantee that work, payment or a client relationship will result. Unless a specific written feature says otherwise, Corevia does not act as an employer, escrow agent or guarantor of payment between members and clients. Agree scope, deliverables, deadlines, fees and payment terms directly and in writing before starting work."],
  ["Fees and payments", "Any applicable course, membership or service fee should be shown before you confirm the relevant purchase. Payment processing is subject to the provider's checkout terms and successful verification. Keep receipts and references. Do not pay personal numbers or private accounts to unlock a job, withdrawal or investment opportunity. Refunds, cancellations and payment disputes are handled under the applicable displayed terms and law."],
  ["No income or investment promise", "The platform provides learning, networking and opportunity-discovery tools. It does not promise jobs, clients, profits, fixed earnings, interest, investment returns or risk-free outcomes. Nothing on the platform is personal financial, investment, legal or tax advice, or an offer to sell securities."],
  ["Availability and third parties", "We work to keep the platform available and secure, but interruptions, delays, errors and third-party outages may occur. External websites, providers, employers and opportunity organisers operate independently; verify them and review their terms before sharing information, paying money or accepting work."],
  ["Suspension and changes", "We may restrict access where reasonably necessary to protect members, investigate suspected misuse, comply with law or maintain platform security. We may update features or these terms. Material updates will be published here; continued use after an update takes effect constitutes acceptance only to the extent permitted by applicable law."],
  ["Liability and governing law", "Nothing in these terms excludes liability that cannot lawfully be excluded. To the extent permitted by law, Corevia is not responsible for losses caused by a member's independent dealings with third parties, inaccurate user submissions, or interruptions beyond its reasonable control. These terms are subject to the laws of Kenya and the jurisdiction of competent Kenyan courts, without limiting any mandatory consumer or data-protection rights."],
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#12352c]">
      <header className="border-b border-[#12352c]/10 bg-white"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5"><Link href="/" className="font-bold">COREVIA RISE</Link><nav className="flex gap-4 text-sm font-semibold"><Link href="/trust">Trust &amp; Safety</Link><Link href="/privacy">Privacy</Link><Link href="/contact">Contact</Link></nav></div></header>
      <article className="mx-auto max-w-4xl px-5 py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#9a7938]">COREVIA HOLDINGS LTD · PLATFORM TERMS</p>
        <h1 className="mt-3 text-4xl font-bold">Terms of Use</h1>
        <p className="mt-3 text-sm text-[#12352c]/60">Last updated: 16 December 2026</p>
        <p className="mt-6 leading-7">These terms govern your use of Corevia Rise Network, Corevia Rise Academy and related services operated by COREVIA HOLDINGS LTD (&quot;Corevia&quot;, &quot;we&quot;, &quot;us&quot;). By using the platform, you agree to these terms and any additional terms presented for a particular paid service.</p>
        <p className="mt-4 rounded-xl border border-amber-700/20 bg-amber-50 p-4 text-sm leading-6 text-amber-950">These terms are a working platform draft and require review by a Kenyan advocate before being treated as final legal terms. Product-specific refund, membership and dispute procedures must also be confirmed against the live business processes.</p>
        <div className="mt-10 space-y-8">{rules.map(([title, body], i) => <section key={title}><h2 className="text-xl font-bold">{i + 1}. {title}</h2><p className="mt-2 leading-7 text-[#12352c]/75">{body}</p></section>)}</div>
        <section className="mt-10 rounded-2xl bg-white p-6"><h2 className="text-xl font-bold">Questions or complaints</h2><p className="mt-2 leading-7">Contact COREVIA HOLDINGS LTD at <a className="underline" href="mailto:coreviaholdingsltd@gmail.com">coreviaholdingsltd@gmail.com</a> or use the <Link className="underline" href="/contact">contact page</Link>.</p></section>
        <p className="mt-8 text-sm text-[#12352c]/60">Related: <Link className="underline" href="/privacy">Privacy Policy</Link> · <Link className="underline" href="/trust">Trust &amp; Safety</Link>.</p>
      </article>
    </main>
  );
}
