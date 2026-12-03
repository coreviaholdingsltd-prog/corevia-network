
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Application = {
  id: string;
  proposal: string;
  portfolioUrl: string | null;
  status: string;
  createdAt: string;
  applicant: { id: string; name: string };
};

type PostedGig = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  workMode: string;
  budgetKsh: number | null;
  budgetType: string;
  createdAt: string;
  applications: Application[];
  _count: { applications: number };
};

type SubmittedApplication = {
  id: string;
  proposal: string;
  portfolioUrl: string | null;
  status: string;
  createdAt: string;
  gig: {
    id: string;
    title: string;
    status: string;
    category: string;
    workMode: string;
    budgetKsh: number | null;
    budgetType: string;
    owner: { name: string };
  };
};

type PendingGig = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string | null;
  workMode: string;
  budgetKsh: number | null;
  budgetType: string;
  createdAt: string;
  owner: { id: string; name: string };
  _count: { applications: number };
};

type PageData = {
  isModerator: boolean;
  postedGigs: PostedGig[];
  myApplications: SubmittedApplication[];
  pendingGigs: PendingGig[];
};

type ManageResult = {
  data: PageData | null;
  signedOut: boolean;
};

async function fetchManageData(signal?: AbortSignal): Promise<ManageResult> {
  const response = await fetch("/api/gigs/manage", {
    cache: "no-store",
    signal,
  });

  const result = await response.json();

  if (response.status === 401) {
    return { data: null, signedOut: true };
  }

  if (!response.ok || result.status !== true) {
    throw new Error(result.error || "Unable to load Gigs management.");
  }

  return { data: result as PageData, signedOut: false };
}

const money = (amount: number | null, type: string) =>
  amount === null
    ? "Budget negotiable"
    : type === "HOURLY"
      ? "KES " + amount.toLocaleString("en-KE") + " / hour"
      : "KES " + amount.toLocaleString("en-KE");

const statusStyle = (status: string) =>
  status === "OPEN" || status === "ACCEPTED"
    ? "bg-emerald-100 text-emerald-900"
    : status === "REJECTED" || status === "DECLINED" || status === "CLOSED"
      ? "bg-rose-100 text-rose-900"
      : "bg-amber-100 text-amber-900";

export default function ManageGigsClient() {
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [busyKey, setBusyKey] = useState("");

  const applicationStats = {
    total: data?.myApplications.length ?? 0,
    submitted: data?.myApplications.filter((item) => item.status === "SUBMITTED").length ?? 0,
    shortlisted: data?.myApplications.filter((item) => item.status === "SHORTLISTED").length ?? 0,
    accepted: data?.myApplications.filter((item) => item.status === "ACCEPTED").length ?? 0,
    declined: data?.myApplications.filter((item) => item.status === "DECLINED").length ?? 0,
    posted: data?.postedGigs.length ?? 0,
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setSignedOut(false);

    try {
      const result = await fetchManageData();
      setData(result.data);
      setSignedOut(result.signedOut);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Gigs management."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void fetchManageData(controller.signal)
      .then((result) => {
        if (!active) return;

        setData(result.data);
        setSignedOut(result.signedOut);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Gigs management."
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function action(key: string, body: Record<string, string>) {
    setBusyKey(key);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/gigs/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok || result.status !== true) {
        throw new Error(result.error || "Action failed.");
      }

      setNotice(result.message || "Updated.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyKey("");
    }
  }

  if (loading && !data && !signedOut) {
    return (
      <main className="min-h-screen bg-[#f7f5ef] p-8 text-[#12352c]">
        Loading your Gigs workspace…
      </main>
    );
  }

  if (signedOut) {
    return (
      <main className="min-h-screen bg-[#f7f5ef] p-6 text-[#12352c]">
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-7">
          <h1 className="text-2xl font-black">Sign in to manage Gigs</h1>
          <p className="mt-2 text-sm leading-6 text-[#12352c]/65">
            Browsing is public. Sign in to post work, track your applications
            or review listings you own.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex rounded-full bg-[#12352c] px-5 py-3 font-bold text-white"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#12352c]">
      <header className="border-b border-[#12352c]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/" className="text-lg font-black">
            COREVIA RISE <span className="text-[#a88949]">/ MY GIGS</span>
          </Link>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link
              href="/gigs"
              className="rounded-full border border-[#12352c]/15 px-4 py-2"
            >
              Browse gigs
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full border border-[#12352c]/15 px-4 py-2"
            >
              Dashboard
            </Link>
            <Link
              href="/missions"
              className="rounded-full border border-[#12352c]/15 px-4 py-2"
            >
              Skill missions
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-[#a88949]">
          Your workspace
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          My Gigs &amp; Applications
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#12352c]/65">
          Manage listings, review applications for your work, and track where
          you have applied. The platform does not collect or hold client
          payments.
        </p>

        <section aria-label="Work activity summary" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#12352c]/55">Applications</p>
            <p className="mt-2 text-3xl font-black">{applicationStats.total}</p>
            <p className="mt-1 text-xs text-[#12352c]/55">All your submissions</p>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#12352c]/55">Shortlisted</p>
            <p className="mt-2 text-3xl font-black">{applicationStats.shortlisted}</p>
            <p className="mt-1 text-xs text-[#12352c]/55">Awaiting client decision</p>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#12352c]/55">Accepted</p>
            <p className="mt-2 text-3xl font-black">{applicationStats.accepted}</p>
            <p className="mt-1 text-xs text-[#12352c]/55">Agree scope and terms next</p>
          </div>
          <div className="rounded-2xl bg-[#182744] p-5 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-white/65">Verified earnings</p>
            <p className="mt-2 text-xl font-black">Not tracked yet</p>
            <p className="mt-1 text-xs text-white/65">Gig budgets are not confirmed income</p>
          </div>
        </section>

        <div className="mt-4 rounded-2xl border border-[#d7a62a]/35 bg-[#fffaf0] p-4 text-sm leading-6 text-[#182744]">
          <strong>Payment clarity:</strong> A listed budget or accepted application is not proof that a client has paid. Confirm the deliverables, payment amount, due date and payer directly before starting. Corevia does not currently hold client funds or guarantee payment.
        </div>

        {notice && (
          <p
            role="status"
            className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        {data?.isModerator && (
          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-[#a88949]">
                  Moderator queue
                </p>
                <h2 className="mt-2 text-2xl font-black">
                  Listings awaiting review
                </h2>
              </div>
              <span className="rounded-full bg-white px-4 py-2 text-xs font-bold ring-1 ring-[#12352c]/10">
                {data.pendingGigs.length} pending
              </span>
            </div>

            {data.pendingGigs.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-white p-5 text-sm text-[#12352c]/65">
                No listings are waiting for review.
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {data.pendingGigs.map((gig) => (
                  <article
                    key={gig.id}
                    className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                        PENDING REVIEW
                      </span>
                      <span className="text-xs text-[#12352c]/55">
                        {gig.category}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-black">{gig.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#12352c]/70">
                      {gig.description}
                    </p>
                    <p className="mt-3 text-xs text-[#12352c]/55">
                      Posted by {gig.owner.name} ·{" "}
                      {gig.location || "Location not specified"} ·{" "}
                      {money(gig.budgetKsh, gig.budgetType)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        disabled={!!busyKey}
                        onClick={() =>
                          void action(gig.id + "-approve", {
                            action: "moderate",
                            gigId: gig.id,
                            status: "OPEN",
                          })
                        }
                        className="rounded-xl bg-[#12352c] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                      >
                        {busyKey === gig.id + "-approve"
                          ? "Approving…"
                          : "Approve listing"}
                      </button>
                      <button
                        disabled={!!busyKey}
                        onClick={() =>
                          void action(gig.id + "-reject", {
                            action: "moderate",
                            gigId: gig.id,
                            status: "REJECTED",
                          })
                        }
                        className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-800 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#a88949]">
                For clients
              </p>
              <h2 className="mt-2 text-2xl font-black">Gigs I posted</h2>
            </div>
            <Link
              href="/gigs"
              className="rounded-full bg-[#12352c] px-5 py-2.5 text-sm font-bold text-white"
            >
              Post another gig
            </Link>
          </div>

          {!data?.postedGigs?.length ? (
            <div className="mt-4 rounded-2xl bg-white p-6">
              <p className="font-bold">You have not posted a gig yet.</p>
              <p className="mt-2 text-sm text-[#12352c]/65">
                Post a clear brief and Corevia will review it before public
                listing.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4">
              {data.postedGigs.map((gig) => (
                <article
                  key={gig.id}
                  className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-black">{gig.title}</h3>
                      <p className="mt-1 text-sm text-[#12352c]/65">
                        {gig.category} · {money(gig.budgetKsh, gig.budgetType)}{" "}
                        · {gig._count.applications} application(s)
                      </p>
                    </div>
                    <span
                      className={
                        "rounded-full px-3 py-1.5 text-xs font-black " +
                        statusStyle(gig.status)
                      }
                    >
                      {gig.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  {gig.status === "PENDING_REVIEW" && (
                    <p className="mt-3 text-sm text-[#12352c]/65">
                      This listing is waiting for Corevia review and is not
                      public yet.
                    </p>
                  )}

                  {(gig.status === "OPEN" || gig.status === "PAUSED") && (
                    <button
                      disabled={!!busyKey}
                      onClick={() =>
                        void action(gig.id + "-close", {
                          action: "listing",
                          gigId: gig.id,
                          status: "CLOSED",
                        })
                      }
                      className="mt-4 rounded-xl border border-[#12352c]/20 px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                      Close listing
                    </button>
                  )}

                  {gig.status === "CLOSED" && (
                    <button
                      disabled={!!busyKey}
                      onClick={() =>
                        void action(gig.id + "-reopen", {
                          action: "listing",
                          gigId: gig.id,
                          status: "OPEN",
                        })
                      }
                      className="mt-4 rounded-xl bg-[#12352c] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Reopen listing
                    </button>
                  )}

                  {gig.applications.length > 0 && (
                    <div className="mt-5 border-t border-[#12352c]/10 pt-4">
                      <h4 className="font-black">Applications</h4>
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        {gig.applications.map((application) => (
                          <div
                            key={application.id}
                            className="rounded-xl bg-[#f7f5ef] p-4"
                          >
                            <div className="flex flex-wrap justify-between gap-2">
                              <p className="font-bold">
                                {application.applicant.name}
                              </p>
                              <span
                                className={
                                  "rounded-full px-2.5 py-1 text-[11px] font-black " +
                                  statusStyle(application.status)
                                }
                              >
                                {application.status}
                              </span>
                            </div>
                            <p className="mt-2 whitespace-pre-line text-sm leading-6">
                              {application.proposal}
                            </p>
                            {application.portfolioUrl && (
                              <a
                                href={application.portfolioUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-block text-sm font-bold underline"
                              >
                                View portfolio ↗
                              </a>
                            )}
                            {!["ACCEPTED", "DECLINED"].includes(
                              application.status
                            ) && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  disabled={!!busyKey}
                                  onClick={() =>
                                    void action(
                                      application.id + "-shortlist",
                                      {
                                        action: "application",
                                        gigId: gig.id,
                                        applicationId: application.id,
                                        status: "SHORTLISTED",
                                      }
                                    )
                                  }
                                  className="rounded-lg border border-[#12352c]/20 bg-white px-3 py-2 text-xs font-bold"
                                >
                                  Shortlist
                                </button>
                                <button
                                  disabled={!!busyKey}
                                  onClick={() =>
                                    void action(application.id + "-accept", {
                                      action: "application",
                                      gigId: gig.id,
                                      applicationId: application.id,
                                      status: "ACCEPTED",
                                    })
                                  }
                                  className="rounded-lg bg-[#12352c] px-3 py-2 text-xs font-bold text-white"
                                >
                                  Accept
                                </button>
                                <button
                                  disabled={!!busyKey}
                                  onClick={() =>
                                    void action(application.id + "-decline", {
                                      action: "application",
                                      gigId: gig.id,
                                      applicationId: application.id,
                                      status: "DECLINED",
                                    })
                                  }
                                  className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-800"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <p className="text-xs font-black uppercase tracking-widest text-[#a88949]">
            As a worker
          </p>
          <h2 className="mt-2 text-2xl font-black">Gigs I applied for</h2>

          {!data?.myApplications?.length ? (
            <div className="mt-4 rounded-2xl bg-white p-6">
              <p className="font-bold">No applications yet.</p>
              <Link
                href="/gigs"
                className="mt-3 inline-block text-sm font-bold underline"
              >
                Browse open gigs
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {data.myApplications.map((application) => (
                <article
                  key={application.id}
                  className="rounded-2xl bg-white p-5 ring-1 ring-[#12352c]/10"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-black">{application.gig.title}</h3>
                    <span
                      className={
                        "rounded-full px-3 py-1 text-xs font-black " +
                        statusStyle(application.status)
                      }
                    >
                      {application.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#12352c]/65">
                    {application.gig.category} · Posted by{" "}
                    {application.gig.owner.name}
                  </p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6">
                    {application.proposal}
                  </p>
                  {application.portfolioUrl && (
                    <a
                      href={application.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-sm font-bold underline"
                    >
                      My portfolio link ↗
                    </a>
                  )}
                  <p className="mt-3 text-xs text-[#12352c]/55">
                    Listing status: {application.gig.status}
                  </p>
                  <p className="mt-2 rounded-lg bg-[#fffaf0] px-3 py-2 text-xs leading-5 text-[#182744]/75">
                    Advertised budget: {money(application.gig.budgetKsh, application.gig.budgetType)}. This is the client&apos;s listing figure, not verified earnings or a payment guarantee.
                  </p>
                  {application.status === "ACCEPTED" && (
                    <p className="mt-2 text-xs font-semibold leading-5 text-emerald-800">
                      Next step: agree the final scope, delivery evidence and payment terms with the client before beginning.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-12 border-t border-[#12352c]/10 py-6 text-center text-xs text-[#12352c]/55">
          Corevia Rise Gigs · Applications are free · Building Trust Through
          Excellence.
        </footer>
      </div>
    </main>
  );
}
