"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  name: string;
  email: string;
  referralCode: string;
  membershipStatus: string;
};
type Referral = {
  id: string;
  name: string;
  registeredAt: string;
  membershipStatus: string;
  membershipPaidAt: string | null;
  rewardEarned: number;
};
type ReferralData = {
  status: boolean;
  total: number;
  active: number;
  pending: number;
  secondLevelTotal: number;
  secondLevelActive: number;
  secondLevelPending: number;
  directRewardEarned: number;
  indirectRewardEarned: number;
  totalRewardEarned: number;
  clients: Referral[];
};
type DashboardResult = {
  user: User | null;
  referrals: ReferralData | null;
  error: string;
  referralError: string;
};

const COREVIA_NETWORK_URL = "https://network.coreviaholdingltd.com";
const money = (amount: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not available";
  return parsed.toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);
  try {
    if (!document.execCommand("copy")) throw new Error("Copy failed");
  } finally {
    document.body.removeChild(textarea);
  }
}

async function fetchDashboardData(signal?: AbortSignal): Promise<DashboardResult> {
  try {
    const response = await fetch("/api/auth/me", { cache: "no-store", signal });
    if (!response.ok) {
      return { user: null, referrals: null, error: "Please sign in to access your dashboard.", referralError: "" };
    }
    const result = (await response.json()) as { user?: User };
    const account = result.user;
    if (!account?.id || !account?.referralCode) {
      return { user: null, referrals: null, error: "Your account information could not be loaded. Please sign in again.", referralError: "" };
    }
    try {
      const referralResponse = await fetch("/api/my-referrals", { cache: "no-store", signal });
      const referralResult = (await referralResponse.json()) as {
        status?: boolean; total?: number; active?: number; pending?: number;
        secondLevelTotal?: number; secondLevelActive?: number; secondLevelPending?: number;
        directRewardEarned?: number; indirectRewardEarned?: number; totalRewardEarned?: number;
        clients?: Referral[]; error?: string;
      };
      if (!referralResponse.ok || referralResult.status !== true || !Array.isArray(referralResult.clients)) {
        return {
          user: account, referrals: null, error: "",
          referralError: referralResult.error || "Unable to load your referrals. Please try again.",
        };
      }
      return {
        user: account,
        referrals: {
          status: true,
          total: Number(referralResult.total) || 0,
          active: Number(referralResult.active) || 0,
          pending: Number(referralResult.pending) || 0,
          secondLevelTotal: Number(referralResult.secondLevelTotal) || 0,
          secondLevelActive: Number(referralResult.secondLevelActive) || 0,
          secondLevelPending: Number(referralResult.secondLevelPending) || 0,
          directRewardEarned: Number(referralResult.directRewardEarned) || 0,
          indirectRewardEarned: Number(referralResult.indirectRewardEarned) || 0,
          totalRewardEarned: Number(referralResult.totalRewardEarned) || 0,
          clients: referralResult.clients.map((client) => ({
            ...client, rewardEarned: Number(client.rewardEarned) || 0,
          })),
        },
        error: "", referralError: "",
      };
    } catch {
      return { user: account, referrals: null, error: "", referralError: "Unable to load referral information. Please try again." };
    }
  } catch {
    return { user: null, referrals: null, error: "Unable to connect to Corevia Rise. Please try again.", referralError: "" };
  }
}

const navigation = [
  { href: "/dashboard", label: "Overview", icon: "⌂" },
  { href: "/wallet", label: "My Wallet", icon: "◈" },
  { href: "/withdraw", label: "Withdrawals", icon: "↗" },
  { href: "/academy", label: "Rise Academy", icon: "▤" },
  { href: "/opportunities", label: "Opportunities", icon: "✧" },
  { href: "/missions", label: "Skill Missions", icon: "◎" },
  { href: "/gigs", label: "Rise Gigs", icon: "▣" },
  { href: "/earn", label: "Corevia Earn", icon: "↗" },
  { href: "/gigs/manage", label: "My Applications", icon: "☷" },
  { href: "/portfolio", label: "My Portfolio", icon: "▧" },
];

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [referrals, setReferrals] = useState<ReferralData | null>(null);
  const [error, setError] = useState("");
  const [referralError, setReferralError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    async function initialLoad() {
      const result = await fetchDashboardData(controller.signal);
      if (cancelled) return;
      setUser(result.user); setReferrals(result.referrals);
      setError(result.error); setReferralError(result.referralError);
      setLoading(false);
    }
    void initialLoad();
    return () => { cancelled = true; controller.abort(); };
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true); setError(""); setReferralError("");
    const result = await fetchDashboardData();
    setUser(result.user); setReferrals(result.referrals);
    setError(result.error); setReferralError(result.referralError);
    setLoading(false);
  }, []);

  const referralLink = user
    ? `${COREVIA_NETWORK_URL}/register?ref=${encodeURIComponent(user.referralCode)}`
    : "";
  async function handleCopyReferralLink() {
    if (!referralLink) return;
    setCopyMessage(""); setCopied(false);
    try {
      await copyText(referralLink);
      setCopied(true); setCopyMessage("Referral link copied successfully.");
    } catch {
      setCopyMessage("Automatic copying failed. Select and copy the referral link above.");
    }
  }
  const totalRewards = referrals?.totalRewardEarned ?? 0;

  async function handleSignOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Sign out failed.");
      router.replace("/login");
    } catch {
      window.alert("Unable to sign out. Please try again.");
    }
  }

  if (loading && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fbf6ea] p-6 text-[#182744]">
        <div className="text-center">
          <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-[#182744]/15 border-t-[#d7a62a]" />
          <p className="mt-4 text-sm font-semibold tracking-wide">Preparing your Corevia experience...</p>
        </div>
      </main>
    );
  }

  if (error && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fbf6ea] p-6 text-[#182744]">
        <div className="w-full max-w-md rounded-3xl border border-[#182744]/10 bg-white p-8 shadow-xl shadow-[#182744]/5">
          <p className="text-xs font-bold uppercase tracking-[.24em] text-[#986b14]">Corevia Rise</p>
          <h1 className="mt-3 text-2xl font-semibold">Member dashboard</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>
          <div className="mt-6 flex gap-3">
            <Link href="/login" className="rounded-xl bg-[#182744] px-5 py-3 text-sm font-semibold text-white">Sign in</Link>
            <button type="button" onClick={() => void loadDashboard()} className="rounded-xl border border-[#182744]/20 px-5 py-3 text-sm font-semibold">Try again</button>
          </div>
        </div>
      </main>
    );
  }
  if (!user) return null;

  const firstName = user.name.trim().split(/\s+/)[0] || "Member";
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const membershipActive = user.membershipStatus.toUpperCase() === "ACTIVE";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#f2e5c7_0,_transparent_32%),radial-gradient(circle_at_bottom_right,_#e1eee7_0,_transparent_35%),_#fbf6ea] text-[#263c61]">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[258px] shrink-0 flex-col border-r border-[#182744]/10 bg-[#182744] px-5 py-7 text-white lg:flex">
          <Link href="/dashboard" className="flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f0d98e]/45 bg-white/10 text-xl font-semibold text-[#f0d98e]">C</div>
            <div>
              <p className="text-[15px] font-bold tracking-[.16em]">COREVIA</p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[.28em] text-[#f0d98e]">Rise Network</p>
            </div>
          </Link>
          <div className="mx-2 mt-9 rounded-2xl border border-white/10 bg-white/[.06] p-4">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#f0d98e]">Member space</p>
            <p className="mt-2 text-sm font-semibold">Your growth, connected.</p>
            <p className="mt-1 text-xs leading-5 text-white/55">Learn. Connect. Grow.</p>
          </div>
          <p className="mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/40">Workspace</p>
          <nav aria-label="Main navigation" className="space-y-1">
            {navigation.map((item) => {
              const active = item.href === "/dashboard";
              return (
                <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${active ? "bg-[#f0d98e] text-[#182744] shadow-lg shadow-black/10" : "text-white/70 hover:bg-white/[.08] hover:text-white"}`}>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-lg ${active ? "bg-white/25" : "bg-white/[.07] text-[#f0d98e]"}`}>{item.icon}</span>
                  {item.label}
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#182744]" />}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-[#f0d98e]/20 bg-[#182744] p-4">
            <p className="text-xs font-semibold text-[#f2e5c7]">Building Trust Through Excellence.</p>
            <p className="mt-2 text-[10px] leading-4 text-white/45">A platform by COREVIA HOLDINGS LTD</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#182744]/10 bg-[#fbf6ea]/95 px-4 py-4 backdrop-blur-md sm:px-7 lg:px-10">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#182744] text-sm font-bold text-[#f0d98e] lg:hidden">C</div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">Corevia Rise</p>
                <p className="text-sm font-semibold text-[#263c61]">Member workspace</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button type="button" onClick={() => void loadDashboard()} disabled={loading}
                className="rounded-xl border border-[#182744]/15 bg-white px-3 py-2 text-xs font-semibold text-[#263c61] transition hover:border-[#d7a62a] disabled:opacity-50 sm:px-4 sm:text-sm">
                {loading ? "Refreshing..." : "↻ Refresh"}
              </button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d7a62a]/60 bg-[#f2e5c7] text-xs font-bold text-[#182744]">{initials}</div>
              <button type="button" onClick={handleSignOut} className="hidden text-xs font-semibold text-[#a52e3f] hover:text-red-800 sm:block">Sign out</button>
            </div>
          </header>

          <nav aria-label="Quick member navigation" className="grid grid-cols-3 gap-2 border-b border-[#182744]/10 bg-white/90 px-4 py-3 sm:px-7 lg:hidden">
            <Link href="/dashboard" aria-current="page" className="rounded-xl bg-[#182744] px-2 py-3 text-center text-xs font-bold text-white">Overview</Link>
            <Link href="/wallet" className="rounded-xl border border-[#182744]/15 bg-white px-2 py-3 text-center text-xs font-bold text-[#263c61]">My Wallet</Link>
            <Link href="/withdraw" className="rounded-xl bg-[#f0d98e] px-2 py-3 text-center text-xs font-extrabold text-[#182744] shadow-sm">Withdraw Funds ↗</Link>
          </nav>

          <div className="px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
            <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#182744] via-[#174e86] to-[#d7a62a] px-6 py-8 text-white shadow-2xl shadow-[#174e86]/20 sm:px-9 sm:py-10">
              <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[28px] border-white/10" />
              <div className="pointer-events-none absolute -right-1 -top-12 h-52 w-52 rounded-full border-[18px] border-[#f2e5c7]/20" />
              <div className="relative z-10 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#f0d98e]/30 bg-white/[.07] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#f2e5c7]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f0d98e]" /> Your member dashboard
                </div>
                <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back, {firstName}.</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-[15px]">
                  Your Corevia journey starts here. Manage your membership, grow your network and discover new opportunities.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/wallet" className="rounded-xl bg-[#f0d98e] px-5 py-3 text-sm font-bold text-[#182744] shadow-lg shadow-black/10 transition hover:bg-[#f2e5c7]">Open my wallet <span aria-hidden="true">→</span></Link>
                  <Link href="/withdraw" className="rounded-xl border border-[#f0d98e]/60 bg-white/[.12] px-5 py-3 text-sm font-bold text-[#f0d98e] transition hover:bg-white/[.2]">Withdraw funds <span aria-hidden="true">↗</span></Link>
                  <Link href="/opportunities" className="rounded-xl border border-white/20 bg-white/[.07] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/[.13]">Explore opportunities</Link>
                </div>
              </div>
              <div className="relative z-10 mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-5 sm:absolute sm:bottom-8 sm:right-8 sm:mt-0 sm:border-0 sm:pt-0">
                <div className="rounded-xl border border-white/10 bg-white/[.07] px-4 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Membership</p>
                  <p className="mt-1 text-sm font-semibold text-[#f2e5c7]">{user.membershipStatus}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[.07] px-4 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Referral code</p>
                  <p className="mt-1 text-sm font-semibold text-white">{user.referralCode}</p>
                </div>
              </div>
            </section>

            <section className="mt-8">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">At a glance</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight">Your network overview</h2>
                </div>
                <span className="text-[11px] text-[#263c61]/45">Live account information</span>
              </div>
              {referralError && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">{referralError}</div>}
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  { label: "Direct referrals", value: referrals ? String(referrals.total) : "—", note: "Members you invited", icon: "◎" },
                  { label: "Active direct members", value: referrals ? String(referrals.active) : "—", note: "Direct memberships activated", icon: "✓" },
                  { label: "Pending direct members", value: referrals ? String(referrals.pending) : "—", note: "Direct members awaiting activation", icon: "◷" },
                  { label: "Second-level members", value: referrals ? String(referrals.secondLevelTotal) : "—", note: "Invited by your direct referrals", icon: "↗" },
                  { label: "Direct rewards", value: referrals ? money(referrals.directRewardEarned) : "—", note: "Recorded level-one rewards", icon: "◇" },
                  { label: "Indirect rewards", value: referrals ? money(referrals.indirectRewardEarned) : "—", note: "Recorded level-two rewards", icon: "◇" },
                  { label: "Total recorded rewards", value: referrals ? money(totalRewards) : "—", note: "Direct + indirect rewards", icon: "◆" },
                ].map((stat) => (
                  <article key={stat.label} className="rounded-2xl border border-[#182744]/[.08] bg-white p-4 shadow-sm shadow-[#182744]/[.03] sm:p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold text-[#263c61]/60 sm:text-xs">{stat.label}</p>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f2e5c7] text-base text-[#986b14]">{stat.icon}</span>
                    </div>
                    <p className="mt-4 break-words text-2xl font-semibold tracking-tight text-[#182744] sm:text-[27px]">{stat.value}</p>
                    <p className="mt-1 text-[10px] text-[#263c61]/45 sm:text-[11px]">{stat.note}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="mt-8 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
              <article className="rounded-2xl border border-[#182744]/[.08] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">Grow your network</p>
                    <h2 className="mt-1 text-lg font-semibold">Your personal referral link</h2>
                    <p className="mt-1 text-xs leading-5 text-[#263c61]/55">Invite people to join Corevia Rise using your unique link.</p>
                  </div>
                  <span className="rounded-full bg-[#f2e5c7] px-3 py-1 text-[10px] font-bold text-[#986b14]">PERSONAL LINK</span>
                </div>
                <div className="mt-5 rounded-xl border border-dashed border-[#d7a62a]/50 bg-[#f7f0df] p-4">
                  <p className="break-all text-xs leading-6 text-[#263c61]/80 sm:text-sm">{referralLink}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={handleCopyReferralLink} className="rounded-xl bg-[#182744] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#174e86]">{copied ? "✓ Copied" : "Copy referral link"}</button>
                  <span className="text-xs text-[#263c61]/50">Code: <strong className="text-[#263c61]">{user.referralCode}</strong></span>
                </div>
                {copyMessage && <p role="status" className={`mt-3 text-xs ${copied ? "text-green-700" : "text-amber-800"}`}>{copyMessage}</p>}
              </article>

              <article className="flex flex-col justify-between rounded-2xl border border-[#e5d9bd]/35 bg-[#e1eee7] p-5 sm:p-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">Account standing</p>
                  <h2 className="mt-2 text-lg font-semibold text-[#182744]">Membership status</h2>
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#182744]/10 bg-white/75 px-3 py-2 text-xs font-bold text-[#182744]">
                    <span className={`h-2 w-2 rounded-full ${membershipActive ? "bg-emerald-600" : "bg-amber-500"}`} />
                    {user.membershipStatus}
                  </div>
                  <p className="mt-4 text-xs leading-6 text-[#263c61]/65">
                    {membershipActive ? "Your membership is active. Your Corevia member services are ready to explore." : "Review your membership and wallet to see the steps required to activate your account."}
                  </p>
                </div>
                <Link href="/wallet" className="mt-6 inline-flex items-center justify-center rounded-xl border border-[#182744]/15 bg-white px-4 py-3 text-xs font-bold text-[#182744] transition hover:border-[#d7a62a]">View membership and wallet →</Link>
              </article>
            </section>

            <section className="mt-8">
              <div className="mb-4">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">Explore Corevia</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">Your growth opportunities</h2>
                <p className="mt-1 text-xs text-[#263c61]/55">Learning, work and professional development in one connected space.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { href: "/academy", icon: "▤", title: "Rise Academy", desc: "Build practical skills and progress through learning pathways.", label: "LEARN" },
                  { href: "/opportunities", icon: "✧", title: "Opportunities", desc: "Discover business, career and collaboration opportunities.", label: "DISCOVER" },
                  { href: "/missions", icon: "◎", title: "Skill Missions", desc: "Put your skills into action through guided missions.", label: "GROW" },
                  { href: "/gigs", icon: "▣", title: "Rise Gigs", desc: "Explore gigs and practical work opportunities.", label: "WORK" },
                ].map((item) => (
                  <Link key={item.href} href={item.href} className="group rounded-2xl border border-[#182744]/[.08] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#d7a62a]/60 hover:shadow-lg hover:shadow-[#182744]/[.06]">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2e5c7] text-xl text-[#986b14]">{item.icon}</span>
                      <span className="text-[9px] font-bold tracking-[.16em] text-[#986b14]">{item.label}</span>
                    </div>
                    <h3 className="mt-5 text-sm font-bold text-[#182744]">{item.title}</h3>
                    <p className="mt-2 min-h-[40px] text-xs leading-5 text-[#263c61]/55">{item.desc}</p>
                    <p className="mt-4 text-xs font-bold text-[#986b14] transition group-hover:text-[#182744]">Explore <span aria-hidden="true">→</span></p>
                  </Link>
                ))}
              </div>
            </section>

            <section className="mt-7 overflow-hidden rounded-[28px] border border-white/80 bg-white/85 p-5 shadow-lg shadow-[#d7a62a]/[.07] backdrop-blur sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#986b14]">A little inspiration</p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-[#263c61]">Your next little win ✨</h2>
                  <p className="mt-1 text-xs text-[#263c61]/60">Choose one small step to keep your momentum growing.</p>
                </div>
                <span className="rounded-full bg-[#f7f0df] px-3 py-2 text-[11px] font-bold text-[#986b14]">GROW AT YOUR PACE 🌷</span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { href: "/academy", emoji: "📚", title: "Learn something", note: "Build a skill today", tint: "bg-[#f2e5c7]" },
                  { href: "/opportunities", emoji: "🌈", title: "Find an opportunity", note: "See what is possible", tint: "bg-[#f7f0df]" },
                  { href: "/gigs", emoji: "💼", title: "Explore a gig", note: "Put your skills to work", tint: "bg-[#e1eee7]" },
                  { href: "/portfolio", emoji: "🌟", title: "Show your growth", note: "Visit your portfolio", tint: "bg-[#f2e5c7]" },
                ].map((item) => (
                  <Link key={item.href} href={item.href} className="group flex items-center gap-3 rounded-2xl border border-[#263c61]/[.06] bg-white p-4 transition hover:-translate-y-1 hover:shadow-md">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${item.tint}`}>{item.emoji}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-[#263c61]">{item.title}</span>
                      <span className="mt-1 block text-[11px] text-[#263c61]/55">{item.note}</span>
                    </span>
                    <span className="ml-auto text-lg text-[#986b14] transition group-hover:translate-x-1">→</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="mt-8 rounded-2xl bg-[#182744] p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#f0d98e]">Corevia learning</p>
                <h2 className="mt-2 text-lg font-semibold">Make your next move count.</h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-white/60">Explore digital skills, AI, programming, business and professional learning pathways.</p>
              </div>
              <Link href="/academy" className="mt-4 inline-flex shrink-0 items-center justify-center rounded-xl bg-[#f0d98e] px-5 py-3 text-xs font-bold text-[#182744] transition hover:bg-[#f2e5c7] sm:mt-0">Explore Rise Academy →</Link>
            </section>

            <section className="mt-9">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#986b14]">Your community</p>
                  <h2 className="mt-1 text-xl font-semibold">Referred members</h2>
                  <p className="mt-1 text-xs text-[#263c61]/55">Registrations and rewards associated with your referral link.</p>
                </div>
                <span className="text-[11px] text-[#263c61]/45">{referrals?.clients.length ?? 0} records</span>
              </div>
              {!referrals && !referralError && <div className="rounded-2xl border border-[#182744]/[.08] bg-white p-6 text-sm text-[#263c61]/55">Loading your referred members...</div>}
              {referrals && referrals.clients.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#182744]/20 bg-white p-8 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f2e5c7] text-xl text-[#986b14]">◎</div>
                  <h3 className="mt-3 text-sm font-bold">Your network starts with an invitation</h3>
                  <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#263c61]/55">Share your referral link. Members who register through it will appear here when their registrations are recorded.</p>
                </div>
              )}
              {referrals && referrals.clients.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-[#182744]/[.08] bg-white shadow-sm">
                  <div className="hidden grid-cols-[1.4fr_1fr_.8fr_.8fr] gap-4 border-b border-[#182744]/[.08] bg-[#f7f0df] px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-[#263c61]/50 sm:grid">
                    <span>Member</span><span>Registered</span><span>Membership</span><span>Reward</span>
                  </div>
                  <div className="divide-y divide-[#182744]/[.07]">
                    {referrals.clients.map((client) => {
                      const status = (client.membershipStatus || "PENDING").toUpperCase();
                      const active = status === "ACTIVE";
                      return (
                        <article key={client.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1.4fr_1fr_.8fr_.8fr] sm:items-center sm:gap-4">
                          <div>
                            <h3 className="text-sm font-semibold">{client.name || "Network Member"}</h3>
                            <p className="mt-1 text-[10px] text-[#263c61]/45 sm:hidden">Registered {formatDate(client.registeredAt)}</p>
                          </div>
                          <p className="hidden text-xs text-[#263c61]/60 sm:block">{formatDate(client.registeredAt)}</p>
                          <div>
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${active ? "bg-emerald-50 text-emerald-800" : status === "SUSPENDED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>{status}</span>
                            <p className="mt-1 text-[10px] text-[#263c61]/45">Paid: {client.membershipPaidAt ? formatDate(client.membershipPaidAt) : "Not yet activated"}</p>
                          </div>
                          <p className="text-xs font-semibold">{money(Number(client.rewardEarned) || 0)}</p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
              {referralError && <button type="button" onClick={() => void loadDashboard()} className="mt-3 text-xs font-semibold text-[#986b14] underline">Retry loading referrals</button>}
            </section>

            <footer className="mt-10 flex flex-col gap-2 border-t border-[#182744]/10 py-6 text-center text-[10px] text-[#263c61]/45 sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <span>© {new Date().getFullYear()} COREVIA HOLDINGS LTD · Corevia Rise</span>
              <span>Building Trust Through Excellence.</span>
              <button type="button" onClick={handleSignOut} className="font-semibold text-[#a52e3f] sm:hidden">Sign out</button>
            </footer>
          </div>
        </div>
      </div>
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-[#182744]/10 bg-[#fbf6ea]/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-2 shadow-[0_-8px_30px_rgba(21,59,48,.08)] backdrop-blur lg:hidden">
        {[
          { href: "/dashboard", label: "Home", icon: "⌂" },
          { href: "/wallet", label: "Wallet", icon: "◈" },
          { href: "/academy", label: "Learn", icon: "▤" },
          { href: "/opportunities", label: "Explore", icon: "✧" },
          { href: "/earn", label: "Earn", icon: "↗" },
          { href: "/gigs", label: "Gigs", icon: "▣" },
        ].map((item) => (
          <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[9px] font-semibold ${item.href === "/dashboard" ? "text-[#986b14]" : "text-[#263c61]/55"}`}>
            <span className="text-lg leading-5">{item.icon}</span>{item.label}
          </Link>
        ))}
      </nav>
      <div className="h-16 lg:hidden" />
    </main>
  );
}
