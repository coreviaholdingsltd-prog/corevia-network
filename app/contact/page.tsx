import Link from "next/link";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#12352c]">
      <header className="border-b border-[#12352c]/10 bg-white"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5"><Link href="/" className="font-bold">COREVIA RISE</Link><nav className="flex gap-4 text-sm font-semibold"><Link href="/trust">Trust &amp; Safety</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav></div></header>
      <article className="mx-auto max-w-4xl px-5 py-16">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#9a7938]">COREVIA HOLDINGS LTD</p>
        <h1 className="mt-3 text-4xl font-bold">Contact Corevia</h1>
        <p className="mt-5 max-w-2xl leading-7 text-[#12352c]/75">For platform support, privacy requests, payment-reconciliation questions, partnership enquiries or formal correspondence, use the official company contact details below. Never send passwords, one-time codes or full payment credentials by email.</p>
        <div className="mt-9 grid gap-5 sm:grid-cols-2">
          <section className="rounded-2xl bg-white p-7"><h2 className="text-xl font-bold">Email</h2><a className="mt-3 inline-block break-all font-semibold underline" href="mailto:coreviaholdingsltd@gmail.com">coreviaholdingsltd@gmail.com</a><p className="mt-3 text-sm leading-6 text-[#12352c]/65">Use a clear subject and include only the minimum information needed to explain your request.</p></section>
          <section className="rounded-2xl bg-white p-7"><h2 className="text-xl font-bold">Postal address</h2><p className="mt-3 leading-7">COREVIA HOLDINGS LTD<br />PO Box 005<br />Kisii 40200<br />Kenya</p></section>
        </div>
        <section className="mt-8 rounded-2xl border border-[#12352c]/10 p-7"><h2 className="text-xl font-bold">Useful destinations</h2><ul className="mt-4 space-y-3 text-sm"><li><Link className="underline" href="/trust">Trust &amp; Safety Centre</Link> — platform safeguards and risk information.</li><li><Link className="underline" href="/privacy">Privacy Policy</Link> — personal-data questions and rights requests.</li><li><Link className="underline" href="/terms">Terms of Use</Link> — platform rules and limitations.</li></ul></section>
      </article>
    </main>
  );
}
