 "use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const STORAGE_KEY = "corevia-rise-skill-missions-v2";

type Mission = {
  id: string;
  number: string;
  category: string;
  title: string;
  time: string;
  brief: string;
  deliverable: string;
  proof: string;
};

type Evidence = {
  fileName: string;
  projectUrl: string;
  notes: string;
  savedAt: string;
  portfolioSaved: boolean;
};

type EvidenceMap = Record<string, Evidence>;
type Draft = Pick<Evidence, "fileName" | "projectUrl" | "notes">;
type DraftMap = Record<string, Draft>;

const missions: Mission[] = [
  {
    id: "cv-profile",
    number: "01",
    category: "Career readiness",
    title: "Create a one-page CV",
    time: "30–45 min",
    brief:
      "Prepare a clear one-page CV with contact details, education, skills and any work, volunteer or project experience.",
    deliverable: "A PDF CV with a professional file name.",
    proof: "Ask a trusted person to check spelling and readability.",
  },
  {
    id: "excel-budget",
    number: "02",
    category: "Computer packages",
    title: "Build a personal budget in Excel or Sheets",
    time: "30–60 min",
    brief:
      "Create a sample monthly budget with income, fixed expenses, flexible expenses, savings and a formula for the balance.",
    deliverable: "A spreadsheet with clear headings and working totals.",
    proof: "Test the formulas by changing one expense and checking the balance.",
  },
  {
    id: "business-poster",
    number: "03",
    category: "Digital creativity",
    title: "Design a simple business poster",
    time: "45–60 min",
    brief:
      "Choose a fictional or real small business and design a readable poster with a service, value proposition and contact method.",
    deliverable: "One poster image or PDF.",
    proof:
      "Check that the text is readable on a phone and that you have permission to use any images or logos.",
  },
  {
    id: "pitch-deck",
    number: "04",
    category: "Communication",
    title: "Make a five-slide pitch deck",
    time: "45–90 min",
    brief:
      "Explain a problem, the intended customer, your solution, how it works and the next step in five simple slides.",
    deliverable: "A five-slide presentation exported to PDF.",
    proof:
      "Present it aloud in two minutes and remove anything you cannot explain.",
  },
  {
    id: "tech-checklist",
    number: "05",
    category: "Computer engineering",
    title: "Write a safe PC troubleshooting checklist",
    time: "30–45 min",
    brief:
      "Write a beginner-friendly checklist for common software issues, backups, cables and basic diagnostic steps.",
    deliverable: "A one-page checklist with clear steps and safety warnings.",
    proof:
      "Do not open power supplies or work on live electrical equipment; keep hardware practice low-voltage and supervised.",
  },
  {
    id: "data-insight",
    number: "06",
    category: "Data skills",
    title: "Turn sample data into three insights",
    time: "45–90 min",
    brief:
      "Use fictional sales or expense data to create one chart and write three observations supported by the data.",
    deliverable: "A chart plus a short explanation of the three insights.",
    proof: "Check totals and state where your sample data came from.",
  },
  {
    id: "service-offer",
    number: "07",
    category: "Freelancing",
    title: "Write a clear service offer",
    time: "20–30 min",
    brief:
      "Choose one service you can realistically deliver, define the output, turnaround time, what you need from a client and a fair starter price.",
    deliverable: "A short service description and a sample of the work.",
    proof:
      "Be honest about your current experience and never promise results you cannot control.",
  },
];

const emptyDraft: Draft = { fileName: "", projectUrl: "", notes: "" };
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validHttpsUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function restoreEvidence(raw: string | null): EvidenceMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return {};

    const restored: EvidenceMap = {};
    for (const mission of missions) {
      const value = parsed[mission.id];
      if (!isRecord(value)) continue;

      const fileName =
        typeof value.fileName === "string" ? value.fileName.slice(0, 180) : "";
      const projectUrl =
        typeof value.projectUrl === "string" &&
        validHttpsUrl(value.projectUrl)
          ? value.projectUrl.slice(0, 300)
          : "";
      const notes =
        typeof value.notes === "string" ? value.notes.slice(0, 1200) : "";

      if (notes.trim().length < 20 || (!fileName && !projectUrl)) continue;

      restored[mission.id] = {
        fileName,
        projectUrl,
        notes,
        savedAt:
          typeof value.savedAt === "string"
            ? value.savedAt
            : new Date().toISOString(),
        portfolioSaved: value.portfolioSaved === true,
      };
    }
    return restored;
  } catch {
    return {};
  }
}

function saveEvidenceMap(value: EvidenceMap): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function pdfText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapPdfText(
  value: string,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontSize: number,
  maxWidth: number,
): string[] {
  const words = pdfText(value).split(" ").filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export default function SkillMissionsPage() {
  const [evidence, setEvidence] = useState<EvidenceMap>({});
  const [drafts, setDrafts] = useState<DraftMap>({});
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [expandedMission, setExpandedMission] = useState<string | null>(
    missions[0].id,
  );

  useEffect(() => {
    let restored: EvidenceMap = {};
    let storageUnavailable = false;
    try {
      restored = restoreEvidence(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      storageUnavailable = true;
    }
    const timer = window.setTimeout(() => {
      setEvidence(restored);
      const nextDrafts: DraftMap = {};
      for (const [id, item] of Object.entries(restored)) {
        nextDrafts[id] = { fileName: item.fileName, projectUrl: item.projectUrl, notes: item.notes };
      }
      setDrafts(nextDrafts);
      if (storageUnavailable) setMessage('Browser storage is unavailable. You can still complete a draft, but it may not persist after leaving this page.');
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const completedCount = useMemo(
    () => missions.filter((mission) => Boolean(evidence[mission.id])).length,
    [evidence],
  );
  const progress = Math.round((completedCount / missions.length) * 100);

  function updateDraft(id: string, field: keyof Draft, value: string) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...(current[id] || emptyDraft), [field]: value },
    }));
  }

  function selectWorkFile(
    id: string,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    updateDraft(id, "fileName", file.name.slice(0, 180));
    setMessage(
      "File name added. The file itself stays on your device and is not uploaded to Corevia.",
    );
  }

  function saveMissionEvidence(id: string) {
    const draft = drafts[id] || emptyDraft;
    const fileName = draft.fileName.trim().slice(0, 180);
    const projectUrl = draft.projectUrl.trim();
    const notes = draft.notes.trim();

    if (notes.length < 20) {
      setMessage("Describe the work you created in at least 20 characters.");
      return;
    }
    if (notes.length > 1200) {
      setMessage("Keep the work description to 1,200 characters or fewer.");
      return;
    }
    if (!fileName && !projectUrl) {
      setMessage("Select a work sample file or add an HTTPS project link.");
      return;
    }
    if (!validHttpsUrl(projectUrl)) {
      setMessage("Project links must be valid HTTPS URLs.");
      return;
    }

    const next: EvidenceMap = {
      ...evidence,
      [id]: {
        fileName,
        projectUrl,
        notes,
        savedAt: new Date().toISOString(),
        portfolioSaved: evidence[id]?.portfolioSaved === true,
      },
    };

    if (!saveEvidenceMap(next)) {
      setMessage(
        "This browser could not save your evidence. Check available storage and try again.",
      );
      return;
    }

    setEvidence(next);
    setMessage(
      "Evidence saved on this device. This is a self-reported record, not an independent assessment.",
    );
  }

  function removeMissionEvidence(id: string) {
    const next = { ...evidence };
    delete next[id];

    if (!saveEvidenceMap(next)) {
      setMessage("Unable to update browser storage.");
      return;
    }
    setEvidence(next);
    setMessage(
      "The local evidence record was removed. Any project already saved to your member portfolio remains there.",
    );
  }

  async function saveToMemberPortfolio(id: string) {
    const item = evidence[id];
    const mission = missions.find((entry) => entry.id === id);
    if (!item || !mission) return;

    setBusy(id);
    setMessage("");

    try {
      const portfolioNote =
        "Submitted through Corevia Rise Skill Missions. Member-submitted evidence; not independently verified by Corevia.";
      const portfolioDetails = [
        item.fileName ? `Work sample filename: ${item.fileName.slice(0, 180)}` : "",
        item.projectUrl ? `Work sample link: ${item.projectUrl.slice(0, 300)}` : "",
      ].filter(Boolean);
      const detailsText = portfolioDetails.join("\n");
      const noteBudget = Math.max(
        20,
        1200 - detailsText.length - portfolioNote.length - 2,
      );
      const description = [
        item.notes.slice(0, noteBudget),
        detailsText,
        portfolioNote,
      ]
        .filter(Boolean)
        .join("\n")
        .slice(0, 1200);

      const response = await fetch("/api/portfolio/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: mission.title,
          category: `Corevia Rise · ${mission.category}`,
          description,
          projectUrl: item.projectUrl || null,
        }),
      });

      const result: unknown = await response.json();
      if (!response.ok) {
        const error =
          isRecord(result) && typeof result.error === "string"
            ? result.error
            : response.status === 401
              ? "Please sign in to save this project to your member portfolio."
              : "Unable to save this project to your member portfolio.";
        setMessage(error);
        return;
      }

      const next: EvidenceMap = {
        ...evidence,
        [id]: { ...item, portfolioSaved: true },
      };
      if (!saveEvidenceMap(next)) {
        setMessage(
          "The project was added to your member portfolio, but this device could not update its local sync marker. Check your portfolio before retrying.",
        );
        return;
      }
      setEvidence(next);
      setMessage("Work sample added to your Corevia member portfolio.");
    } catch {
      setMessage(
        "Network error while saving to your member portfolio. Your local evidence record is still available.",
      );
    } finally {
      setBusy("");
    }
  }

  async function downloadPortfolioPdf() {
    setBusy("pdf");
    setMessage("");

    try {
      const pdf = await PDFDocument.create();
      const regular = await pdf.embedFont(StandardFonts.Helvetica);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const margin = 48;
      const maxWidth = pageWidth - margin * 2;
      let page = pdf.addPage([pageWidth, pageHeight]);
      let y = pageHeight - 58;

      const drawText = (
        value: string,
        options?: { bold?: boolean; size?: number; color?: ReturnType<typeof rgb> },
      ) => {
        const size = options?.size ?? 10;
        const font = options?.bold ? bold : regular;
        const lines = wrapPdfText(value, font, size, maxWidth);
        for (const line of lines) {
          if (y < 58) {
            page = pdf.addPage([pageWidth, pageHeight]);
            y = pageHeight - 58;
          }
          page.drawText(line, {
            x: margin,
            y,
            size,
            font,
            color: options?.color ?? rgb(0.10, 0.15, 0.27),
          });
          y -= size + 5;
        }
      };

      drawText("COREVIA RISE | SKILL MISSIONS", {
        bold: true,
        size: 11,
        color: rgb(0.62, 0.43, 0.08),
      });
      y -= 10;
      drawText("My Practice Portfolio", { bold: true, size: 24 });
      y -= 4;
      drawText(
        `Progress: ${completedCount} of ${missions.length} missions recorded (${progress}%).`,
        { bold: true, size: 12 },
      );
      drawText(
        `Prepared: ${new Date().toLocaleDateString("en-KE", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })}`,
      );
      y -= 12;
      drawText(
        "This is a self-reported practice log. It is not an examination result, professional licence, verified qualification or guarantee of employment.",
      );
      y -= 14;

      for (const mission of missions) {
        const item = evidence[mission.id];
        drawText(`${mission.number}. ${mission.title}`, {
          bold: true,
          size: 13,
        });
        drawText(
          item
            ? "Status: Evidence recorded (member-submitted; not independently verified)"
            : "Status: Not yet completed",
          { bold: true, size: 9 },
        );
        drawText(`Expected work: ${mission.deliverable}`);
        if (item) {
          if (item.fileName) drawText(`File name: ${item.fileName}`);
          if (item.projectUrl) drawText(`Project link: ${item.projectUrl}`);
          drawText(`Work description: ${item.notes}`);
          drawText(
            `Evidence record date: ${new Date(item.savedAt).toLocaleDateString("en-KE")}`,
          );
          drawText(
            `Member portfolio sync: ${item.portfolioSaved ? "Added to member portfolio" : "Not synced to member portfolio"}`,
          );
        }
        y -= 12;
      }

      y -= 4;
      drawText("COREVIA HOLDINGS LTD", { bold: true, size: 11 });
      drawText("Building Trust Through Excellence.");
      drawText(
        "Keep the original work files and share them only when you are comfortable doing so.",
      );

      const bytes = await pdf.save();
      const pdfBlobBytes = new Uint8Array(bytes);
      const blob = new Blob([pdfBlobBytes.buffer], { type: String.fromCharCode(97,112,112,108,105,99,97,116,105,111,110,47,112,100,102) });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "corevia-rise-practice-portfolio.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setMessage("Your PDF practice portfolio has been downloaded.");
    } catch {
      setMessage(
        "The PDF could not be generated in this browser. Your saved evidence remains available.",
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="min-h-screen bg-[#fbf6ea] text-[#182744]">
      <header className="border-b border-[#182744]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/" className="text-lg font-black tracking-tight">
            COREVIA RISE <span className="text-[#b88618]">/ SKILL MISSIONS</span>
          </Link>
          <nav
            aria-label="Skill mission navigation"
            className="flex flex-wrap gap-2 text-sm font-semibold"
          >
            <Link
              href="/opportunities"
              className="rounded-full border border-[#182744]/15 px-4 py-2 hover:bg-[#fbf6ea]"
            >
              Opportunities
            </Link>
            <Link
              href="/academy"
              className="rounded-full border border-[#182744]/15 px-4 py-2 hover:bg-[#fbf6ea]"
            >
              Academy
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[#182744] px-4 py-2 text-white hover:bg-[#176b4a]"
            >
              Join Corevia Rise
            </Link>
          </nav>
        </div>
      </header>

      <section className="bg-[#182744] text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#f0d98e]">
            Learn by doing · Keep your evidence
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight sm:text-6xl">
            Small missions. Real work samples. A stronger next step.
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-white/80">
            Complete practical starter challenges, record the work you create,
            add selected projects to your member portfolio and download a PDF
            summary. Explore all seven missions without paying or signing in.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#missions"
              className="rounded-full bg-[#f0d98e] px-6 py-3 font-bold text-[#182744] hover:bg-[#e7cb75]"
            >
              Choose a mission
            </a>
            <button
              type="button"
              onClick={downloadPortfolioPdf}
              disabled={!ready || busy === "pdf"}
              className="rounded-full border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === "pdf" ? "Preparing PDF…" : "Download PDF portfolio"}
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="rounded-3xl border border-[#182744]/10 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#b88618]">
                Your progress
              </p>
              <h2 className="mt-2 text-2xl font-black">
                {completedCount} of {missions.length} missions with evidence
              </h2>
            </div>
            <p className="text-3xl font-black text-[#b88618]">{progress}%</p>
          </div>
          <div
            className="mt-4 h-3 overflow-hidden rounded-full bg-[#182744]/10"
            role="progressbar"
            aria-label="Skill mission evidence progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="h-full rounded-full bg-[#d7a62a] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-sm leading-6 text-[#182744]/65">
            {ready
              ? "Evidence records are stored in this browser on this device. They are not automatically synced to your account."
              : "Loading your saved evidence…"}{" "}
            A recorded mission means you have submitted your own work details;
            it does not mean Corevia has independently assessed or certified it.
          </p>
          {message && (
            <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold text-[#182744]">
              {message}
            </p>
          )}
        </div>
      </section>

      <section
        id="missions"
        className="mx-auto max-w-7xl px-5 pb-12 sm:px-8 sm:pb-16"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#b88618]">
              Choose your first challenge
            </p>
            <h2 className="mt-2 text-3xl font-black">Seven practical missions</h2>
            <p className="mt-3 max-w-2xl leading-7 text-[#182744]/70">
              These are starter projects, not proof of employment or
              professional certification. Keep your original files so
              employers or clients can inspect the actual work.
            </p>
          </div>
          <Link
            href="/academy"
            className="font-bold underline decoration-[#d7a62a] decoration-2 underline-offset-4"
          >
            Find related lessons ↗
          </Link>
        </div>

        <div className="mt-7 grid gap-4 lg:grid-cols-2">
          {missions.map((mission) => {
            const item = evidence[mission.id];
            const draft = drafts[mission.id] || emptyDraft;
            const isExpanded = expandedMission === mission.id;

            return (
              <article
                key={mission.id}
                className={`rounded-3xl border bg-white p-5 sm:p-6 ${
                  item
                    ? "border-[#d7a62a] ring-1 ring-[#d7a62a]/30"
                    : "border-[#182744]/10"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-[#fbf6ea] px-3 py-1.5 text-xs font-bold">
                    {mission.category}
                  </span>
                  <span className="text-sm font-black text-[#d7a62a]">
                    {mission.number} / 07
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-extrabold">{mission.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#182744]/75">
                  {mission.brief}
                </p>
                <div className="mt-4 rounded-xl bg-[#fbf6ea] p-4">
                  <p className="text-xs font-black uppercase tracking-wide text-[#b88618]">
                    Deliverable · {mission.time}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {mission.deliverable}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#182744]/65">
                    {mission.proof}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <span
                    className={`text-xs font-bold ${
                      item ? "text-[#176b4a]" : "text-[#182744]/55"
                    }`}
                  >
                    {item ? "Evidence recorded" : "Evidence required"}
                  </span>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={`evidence-${mission.id}`}
                    onClick={() =>
                      setExpandedMission(isExpanded ? null : mission.id)
                    }
                    className="rounded-xl bg-[#182744] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#24416f] focus:outline-none focus:ring-2 focus:ring-[#d7a62a] focus:ring-offset-2"
                  >
                    {isExpanded
                      ? "Close evidence form"
                      : item
                        ? "Edit evidence"
                        : "Add work evidence"}
                  </button>
                </div>

                {isExpanded && (
                  <div
                    id={`evidence-${mission.id}`}
                    className="mt-5 space-y-4 border-t border-[#182744]/10 pt-5"
                  >
                    <div>
                      <label
                        htmlFor={`file-${mission.id}`}
                        className="mb-1.5 block text-sm font-bold"
                      >
                        Work sample file
                      </label>
                      <input
                        id={`file-${mission.id}`}
                        type="file"
                        onChange={(event) =>
                          selectWorkFile(mission.id, event)
                        }
                        className="block w-full rounded-xl border border-[#182744]/15 bg-white p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#fbf6ea] file:px-3 file:py-2 file:font-semibold"
                      />
                      <input
                        type="text"
                        maxLength={180}
                        value={draft.fileName}
                        onChange={(event) =>
                          updateDraft(
                            mission.id,
                            "fileName",
                            event.target.value,
                          )
                        }
                        placeholder="Or enter the file name (e.g. my-cv.pdf)"
                        aria-label="Work sample file name"
                        className="mt-2 w-full rounded-xl border border-[#182744]/15 px-3 py-2.5 text-sm outline-none focus:border-[#b88618] focus:ring-2 focus:ring-[#d7a62a]/25"
                      />
                      <p className="mt-1 text-xs leading-5 text-[#182744]/55">
                        Selecting a file records its name only. The file stays
                        on your device and is not uploaded.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor={`url-${mission.id}`}
                        className="mb-1.5 block text-sm font-bold"
                      >
                        Public HTTPS work sample link (optional)
                      </label>
                      <input
                        id={`url-${mission.id}`}
                        type="url"
                        maxLength={300}
                        value={draft.projectUrl}
                        onChange={(event) =>
                          updateDraft(
                            mission.id,
                            "projectUrl",
                            event.target.value,
                          )
                        }
                        placeholder="https://…"
                        className="w-full rounded-xl border border-[#182744]/15 px-3 py-2.5 text-sm outline-none focus:border-[#b88618] focus:ring-2 focus:ring-[#d7a62a]/25"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`notes-${mission.id}`}
                        className="mb-1.5 block text-sm font-bold"
                      >
                        What did you create and check?
                      </label>
                      <textarea
                        id={`notes-${mission.id}`}
                        rows={4}
                        maxLength={1200}
                        minLength={20}
                        value={draft.notes}
                        onChange={(event) =>
                          updateDraft(mission.id, "notes", event.target.value)
                        }
                        placeholder="Describe the work, tools used, what you tested and what you learned (20–1,200 characters)."
                        className="w-full rounded-xl border border-[#182744]/15 px-3 py-2.5 text-sm leading-6 outline-none focus:border-[#b88618] focus:ring-2 focus:ring-[#d7a62a]/25"
                      />
                      <p className="mt-1 text-right text-xs text-[#182744]/50">
                        {draft.notes.length}/1,200
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => saveMissionEvidence(mission.id)}
                        disabled={!ready}
                        className="rounded-xl bg-[#176b4a] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#12583d] disabled:opacity-50"
                      >
                        Save evidence and mark recorded
                      </button>
                      {item && (
                        <button
                          type="button"
                          onClick={() => removeMissionEvidence(mission.id)}
                          className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50"
                        >
                          Remove local record
                        </button>
                      )}
                    </div>

                    {item && (
                      <div className="rounded-xl border border-[#d7a62a]/40 bg-[#fbf6ea] p-4">
                        <p className="text-sm font-bold">Saved evidence</p>
                        {item.fileName && (
                          <p className="mt-1 break-all text-sm">
                            File: {item.fileName}
                          </p>
                        )}
                        {item.projectUrl && (
                          <p className="mt-1 break-all text-sm">
                            Link:{" "}
                            <a
                              href={item.projectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold underline"
                            >
                              Open work sample
                            </a>
                          </p>
                        )}
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                          {item.notes}
                        </p>
                        <p className="mt-2 text-xs text-[#182744]/60">
                          Recorded {new Date(item.savedAt).toLocaleString("en-KE")}
                          {" · "}
                          {item.portfolioSaved
                            ? "Added to member portfolio"
                            : "Not yet added to member portfolio"}
                        </p>
                        <button
                          type="button"
                          onClick={() => saveToMemberPortfolio(mission.id)}
                          disabled={busy === mission.id || item.portfolioSaved}
                          className="mt-3 rounded-lg border border-[#182744]/20 bg-white px-3 py-2 text-sm font-bold hover:bg-[#fbf6ea] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busy === mission.id
                            ? "Saving…"
                            : item.portfolioSaved
                              ? "Saved to member portfolio"
                              : "Add to my member portfolio"}
                        </button>
                        <p className="mt-2 text-xs leading-5 text-[#182744]/55">
                          Member portfolio saving requires sign-in. The local
                          evidence record remains on this device.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-[#182744]/10 bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-10 sm:px-8 sm:py-14 md:grid-cols-2">
          <article className="rounded-3xl bg-[#fbf6ea] p-6">
            <h2 className="text-xl font-black">
              Want to build the skill behind a mission?
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#182744]/70">
              Explore structured courses in Microsoft Office, data analysis,
              computer support, programming, engineering foundations and
              business skills.
            </p>
            <Link
              href="/academy"
              className="mt-5 inline-flex rounded-xl bg-[#182744] px-5 py-3 font-bold text-white"
            >
              Explore Academy
            </Link>
          </article>
          <article className="rounded-3xl border border-[#182744]/10 p-6">
            <h2 className="text-xl font-black">Ready to find opportunities?</h2>
            <p className="mt-3 text-sm leading-6 text-[#182744]/70">
              Browse official Kenyan job portals and youth-support programmes.
              Confirm requirements directly with each provider before applying.
            </p>
            <Link
              href="/opportunities"
              className="mt-5 inline-flex rounded-xl border border-[#182744]/20 px-5 py-3 font-bold"
            >
              Explore opportunities
            </Link>
          </article>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-7 text-sm text-[#182744]/60 sm:px-8">
        <span>COREVIA HOLDINGS LTD · Building Trust Through Excellence.</span>
        <Link href="/" className="font-bold underline underline-offset-4">
          Back to Corevia Rise
        </Link>
      </footer>
    </main>
  );
}
