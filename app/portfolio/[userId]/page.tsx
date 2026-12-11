import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member Portfolio | Corevia Network",
  description: "Explore a member's professional skills and selected public work on Corevia Network.",
};

type Props = { params: Promise<{ userId: string }> };

// Public text is screened at render time as a second privacy layer.
// Members should still avoid submitting sensitive information in the first place.
function safePublicUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const privateParameter = /^(?:token|access_token|auth|authorization|key|api_key|secret|session|email|phone|referral|code)$/i;
    if ([...url.searchParams.keys()].some((key) => privateParameter.test(key))) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function publicText(value: string | null | undefined): string {
  return (value || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[private contact removed]")
    .replace(/(?:\+?254|0)(?:7\d{8}|1\d{8})/g, "[private contact removed]")
    .replace(/\bCVC[A-Z0-9]{6,}\b/gi, "[private referral code removed]")
    .replace(/\b(?:password|passcode|api[_ -]?key|secret)\s*[:=]\s*\S+/gi, "[private detail removed]")
    .trim();
}

export default async function PublicPortfolioPage({ params }: Props) {
  const { userId } = await params;
  const profile = await prisma.memberProfile.findFirst({
    where: { userId, isPublic: true },
    select: {
        headline: true,
        bio: true,
        location: true,
        skills: true,
        websiteUrl: true,
        linkedinUrl: true,
        updatedAt: true,
        user: { select: { id: true, name: true } },
        items: {
          orderBy: { createdAt: "desc" },
          take: 30,
          select: {
            id: true,
            title: true,
            category: true,
            description: true,
            projectUrl: true,
            createdAt: true,
          },
        },
    },
  });
  if (!profile) notFound();

  const skills = profile.skills.split(",").map((skill) => publicText(skill)).filter(Boolean).slice(0, 30);
  const externalLinks = [
    safePublicUrl(profile.websiteUrl)
      ? { label: "Website", url: safePublicUrl(profile.websiteUrl)! }
      : null,
    safePublicUrl(profile.linkedinUrl)
      ? { label: "LinkedIn", url: safePublicUrl(profile.linkedinUrl)! }
      : null,
  ].filter((link): link is { label: string; url: string } => Boolean(link));

  const samples = profile.items.map((item) => ({
    ...item,
    projectUrl: safePublicUrl(item.projectUrl),
    title: publicText(item.title),
    category: publicText(item.category),
    description: publicText(item.description),
  })).filter((item) => item.title && item.description);

  return (
    <main className="min-h-screen bg-[#f5f3ed] text-[#142b3b]">
      <header className="border-b border-[#142b3b]/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="text-lg font-black tracking-tight">
            COREVIA <span className="text-[#bd8b27]">NETWORK</span>
            <span className="ml-2 text-xs font-semibold tracking-[0.18em] text-[#142b3b]/45">PORTFOLIO</span>
          </Link>
          <nav className="flex flex-wrap gap-2 text-sm font-bold">
            <Link href="/gigs" className="rounded-full border border-[#142b3b]/15 px-4 py-2.5 hover:bg-[#f5f3ed]">Browse Gigs</Link>
            <Link href="/login" className="rounded-full bg-[#142b3b] px-5 py-2.5 text-white hover:bg-[#203e52]">Join Corevia</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-14">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#142b3b] p-7 text-white shadow-xl sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[42px] border-white/5" />
          <div className="relative max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e3bd69]/35 bg-white/5 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.2em] text-[#e3bd69]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e3bd69]" /> Public member portfolio
            </span>
            <h1 className="mt-6 text-3xl font-black tracking-tight sm:text-5xl">{publicText(profile.user.name) || "Corevia Network Member"}</h1>
            {profile.headline && <p className="mt-4 max-w-3xl text-lg font-semibold leading-8 text-white/85 sm:text-xl">{publicText(profile.headline)}</p>}
            {profile.bio && <p className="mt-6 max-w-3xl whitespace-pre-line text-sm leading-7 text-white/75 sm:text-base">{publicText(profile.bio)}</p>}
            <p className="mt-8 text-xs font-medium text-white/50">Published by the member · Contact details and account information are not displayed.</p>
          </div>
        </section>

        {skills.length > 0 && (
          <section className="mt-7 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#142b3b]/8 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-black uppercase tracking-[0.2em] text-[#bd8b27]">Capabilities</p><h2 className="mt-2 text-2xl font-black">Skills & strengths</h2></div>
              <span className="text-xs font-semibold text-[#142b3b]/45">{skills.length} listed</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">{skills.map((skill, index) => <span key={index} className="rounded-full bg-[#f5f3ed] px-4 py-2.5 text-sm font-semibold text-[#142b3b] ring-1 ring-[#142b3b]/5">{skill}</span>)}</div>
          </section>
        )}

        {externalLinks.length > 0 && (
          <section className="mt-7 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#142b3b]/8 sm:p-8">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#bd8b27]">Around the web</p>
            <h2 className="mt-2 text-2xl font-black">Professional links</h2>
            <div className="mt-5 flex flex-wrap gap-3">{externalLinks.map((link) => <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#142b3b]/15 px-5 py-3 text-sm font-bold hover:border-[#bd8b27] hover:bg-[#f5f3ed]">{link.label} <span aria-hidden="true">↗</span></a>)}</div>
          </section>
        )}

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-black uppercase tracking-[0.2em] text-[#bd8b27]">Selected work</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Work samples</h2><p className="mt-2 text-sm text-[#142b3b]/60">Examples shared by this member.</p></div>
            <span className="rounded-full border border-[#142b3b]/10 bg-white px-4 py-2 text-xs font-bold">{samples.length} published</span>
          </div>
          {samples.length === 0 ? <div className="mt-5 rounded-3xl border border-dashed border-[#142b3b]/20 bg-white p-8 text-sm text-[#142b3b]/60">No work samples have been published yet.</div> : <div className="mt-5 grid gap-5 md:grid-cols-2">{samples.map((item) => <article key={item.id} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#142b3b]/8 transition hover:-translate-y-0.5 hover:shadow-md"><p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#bd8b27]">{item.category || "Work sample"}</p><h3 className="mt-3 text-xl font-black">{item.title}</h3><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#142b3b]/70">{item.description}</p>{item.projectUrl && <a href={item.projectUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex rounded-full bg-[#142b3b] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#203e52]">View project <span className="ml-2" aria-hidden="true">↗</span></a>}</article>)}</div>}
        </section>

        <footer className="mt-12 border-t border-[#142b3b]/10 pt-6 text-xs leading-6 text-[#142b3b]/50">
          This portfolio is published by its member. Corevia Network does not independently certify user-submitted claims. Confirm ownership, scope and terms before engaging. Do not rely on a portfolio as a guarantee of qualifications, selection or income.
        </footer>
      </div>
    </main>
  );
}
