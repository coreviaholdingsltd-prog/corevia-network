import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Corevia Earn | Corevia Rise",
  description:
    "Discover real work, build practical skills and explore revenue-funded earning opportunities on Corevia Rise.",
};

const pathways = [
  {
    number: "01",
    title: "Rise Gigs",
    description:
      "Browse client-posted projects, review the scope and budget, and apply with a proposal that shows how you can deliver.",
    href: "/gigs",
    action: "Browse gigs",
    status: "Available",
  },
  {
    number: "02",
    title: "Skill Missions",
    description:
      "Practise useful skills through guided projects and build work samples you can share with prospective clients.",
    href: "/missions",
    action: "Build your skills",
    status: "Available",
  },
  {
    number: "03",
    title: "Opportunities",
    description:
      "Explore public work and business-support channels. Check each provider's eligibility, terms and deadlines before applying.",
    href: "/opportunities",
    action: "Explore opportunities",
    status: "Available",
  },
  {
    number: "04",
    title: "Rise Academy",
    description:
      "Develop practical knowledge that can help you prepare for client work, entrepreneurship and employment.",
    href: "/academy",
    action: "Explore learning",
    status: "Available",
  },
];

const futureChannels = [
  {
    title: "Business-funded campaigns",
    description:
      "Businesses fund approved campaigns and pay for verified, clearly scoped deliverables. Eligible contributors receive the agreed share.",
  },
  {
    title: "Marketplace and sales",
    description:
      "Sellers list products or services, customers pay for genuine purchases, and Corevia may earn a disclosed transaction commission.",
  },
  {
    title: "Affiliate partnerships",
    description:
      "Approved partners earn commissions on verified sales generated for participating merchants—not for recruiting members.",
  },
];

export default function EarnPage() {
  return (
    <main className="min-h-screen bg-[#fbf6ea] text-[#182744]">
      <header className="border-b border-[#182744]/10 bg-white/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/" className="text-lg font-black tracking-tight">
            COREVIA RISE <span className="text-[#d7a62a]">/ EARN</span>
          </Link>
          <nav aria-label="Earn navigation" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <Link href="/gigs" className="rounded-full border border-[#182744]/15 px-4 py-2">Rise Gigs</Link>
            <Link href="/opportunities" className="rounded-full border border-[#182744]/15 px-4 py-2">Opportunities</Link>
            <Link href="/business-campaigns" className="rounded-full border border-[#176b4a]/25 px-4 py-2 text-[#176b4a]">For Businesses</Link>
            <Link href="/login" className="rounded-full border border-[#182744]/15 px-4 py-2">Sign in</Link>
            <Link href="/register" className="rounded-full bg-[#182744] px-4 py-2 text-white">Join Corevia Rise</Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#182744] via-[#174e86] to-[#176b4a] text-white">
        <div aria-hidden="true" className="absolute -right-24 -top-28 h-96 w-96 rounded-full border-[42px] border-[#d7a62a]/20" />
        <div aria-hidden="true" className="absolute -bottom-36 left-1/3 h-80 w-80 rounded-full bg-[#a52e3f]/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
          <p className="text-xs font-black uppercase tracking-[.25em] text-[#f4d982]">A fairer way to grow together</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-black leading-tight sm:text-6xl">
            Earn by creating value. Grow with Corevia.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-white/80 sm:text-lg">
            Find real projects, build useful skills and connect with businesses and clients.
            Our goal is a marketplace where customer revenue supports contributor earnings
            and Corevia earns a transparent platform share.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/gigs" className="rounded-full bg-[#f4d982] px-7 py-3.5 font-bold text-[#182744] hover:bg-white">Find work on Rise Gigs</Link>
            <Link href="/missions" className="rounded-full border border-white/30 px-7 py-3.5 font-bold text-white hover:bg-white/10">Build your portfolio</Link>
          </div>
          <p className="mt-5 max-w-2xl text-xs leading-6 text-white/60">
            No guaranteed income. Opportunities depend on real clients, approved work, delivery and agreed payment terms.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[.22em] text-[#986b14]">Choose your path</p>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl">Ways to get started today</h2>
          <p className="mt-4 leading-7 text-[#182744]/70">
            These links lead to existing Corevia Rise features. Browse opportunities and build
            your profile before committing to any work.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {pathways.map((item) => (
            <article key={item.number} className="rounded-3xl border border-[#182744]/10 bg-white p-6 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-black tracking-[.18em] text-[#986b14]">{item.number} / COREVIA RISE</span>
                <span className="rounded-full bg-[#e7f2eb] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#176b4a]">{item.status}</span>
              </div>
              <h3 className="mt-5 text-2xl font-extrabold">{item.title}</h3>
              <p className="mt-3 min-h-20 text-sm leading-7 text-[#182744]/70">{item.description}</p>
              <Link href={item.href} className="mt-5 inline-flex rounded-full bg-[#182744] px-5 py-3 text-sm font-bold text-white hover:bg-[#174e86]">{item.action} <span aria-hidden="true" className="ml-2">→</span></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-[#182744]/10 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:py-16">
          <div>
            <p className="text-xs font-black uppercase tracking-[.22em] text-[#986b14]">The shared-value model</p>
            <h2 className="mt-3 text-3xl font-black">The customer funds the value.</h2>
            <p className="mt-4 leading-7 text-[#182744]/70">
              The sustainable model we are building is not based on taking deposits from new
              members to pay existing members. A business or customer pays for a real product,
              service or completed deliverable. The contributor receives the agreed share and
              Corevia earns a clearly disclosed platform fee.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <article className="rounded-2xl bg-[#f7f0df] p-5">
              <p className="text-xs font-black text-[#986b14]">01 / CUSTOMER</p>
              <h3 className="mt-3 text-lg font-extrabold">Pays for value</h3>
              <p className="mt-2 text-sm leading-6 text-[#182744]/70">A real purchase, service, campaign or agreed project.</p>
            </article>
            <article className="rounded-2xl bg-[#e7f2eb] p-5">
              <p className="text-xs font-black text-[#176b4a]">02 / CONTRIBUTOR</p>
              <h3 className="mt-3 text-lg font-extrabold">Earns a share</h3>
              <p className="mt-2 text-sm leading-6 text-[#182744]/70">Payment for verified work or a qualifying sale.</p>
            </article>
            <article className="rounded-2xl bg-[#e9edf5] p-5">
              <p className="text-xs font-black text-[#174e86]">03 / COREVIA</p>
              <h3 className="mt-3 text-lg font-extrabold">Earns a fee</h3>
              <p className="mt-2 text-sm leading-6 text-[#182744]/70">A disclosed commission for providing the platform and service.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
        <p className="text-xs font-black uppercase tracking-[.22em] text-[#986b14]">Expansion roadmap</p>
        <h2 className="mt-3 text-3xl font-black">More earning channels are planned</h2>
        <p className="mt-3 max-w-3xl leading-7 text-[#182744]/70">
          These channels are proposals, not active earning or payment services yet. They will only
          launch after customer funding, verification, transparent fee rules and payment controls are ready.
        </p>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {futureChannels.map((item) => (
            <article key={item.title} className="rounded-2xl border border-dashed border-[#182744]/20 bg-white p-6">
              <span className="rounded-full bg-[#f7f0df] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#986b14]">Planned</span>
              <h3 className="mt-4 text-xl font-extrabold">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#182744]/70">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="rounded-3xl bg-[#182744] px-6 py-10 text-white sm:px-10">
          <h2 className="text-2xl font-black sm:text-3xl">A clear promise to every member</h2>
          <ul className="mt-5 grid gap-3 text-sm leading-6 text-white/80 sm:grid-cols-2">
            <li>✓ No fee to apply for a gig.</li>
            <li>✓ No payment for recruitment or joining a downline.</li>
            <li>✓ No invented vacancies or guaranteed-income claims.</li>
            <li>✓ Agree scope, deliverables and payment terms before work starts.</li>
            <li>✓ Never pay an unknown person to unlock a job or release earnings.</li>
            <li>✓ Corevia will clearly label features that are still being developed.</li>
          </ul>
          <p className="mt-7 border-t border-white/15 pt-5 text-xs leading-6 text-white/55">
            Important: Corevia Rise currently connects users with opportunities; its Gigs feature
            does not hold funds or process client payments. Clients and workers must agree and
            manage payment terms directly before work begins. Corevia does not guarantee selection,
            work availability or income.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/gigs" className="rounded-full bg-[#f4d982] px-6 py-3 font-bold text-[#182744]">Explore Rise Gigs</Link>
            <Link href="/" className="rounded-full border border-white/25 px-6 py-3 font-bold text-white">Back to Corevia Rise</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#182744]/10 px-5 py-8 text-center text-sm text-[#182744]/60">
        <p className="font-semibold">COREVIA HOLDINGS LTD</p>
        <p className="mt-1">Building Trust Through Excellence. · Corevia Rise</p>
      </footer>
    </main>
  );
}
