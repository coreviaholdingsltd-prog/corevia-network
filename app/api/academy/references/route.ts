import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { getAcademyReviewer } from "@/lib/academy-review-auth";
import { findAcademyCourse } from "@/lib/academy-catalog";

const sourceTypes = new Set([
  "PEER_REVIEWED",
  "TEXTBOOK",
  "GOVERNMENT_GUIDANCE",
  "OFFICIAL_STANDARD",
  "VENDOR_DOCUMENTATION",
  "OTHER",
]);

function getStageKey(course: NonNullable<ReturnType<typeof findAcademyCourse>>) {
  return course.isProgrammeStage
    ? String(course.programmeLevel ?? "FOUNDATION").toUpperCase().replace(/[^A-Z0-9]+/g, "_")
    : "SHORT_COURSE";
}

function validHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const user = await getAcademyUser();
    if (!user) return NextResponse.json({ error: "Please sign in to view course references." }, { status: 401 });
    const params = new URL(request.url).searchParams;
    const courseId = params.get("courseId")?.trim() ?? "";
    const course = findAcademyCourse(courseId);
    if (!course || !course.published) return NextResponse.json({ error: "Published course not found." }, { status: 404 });
    const stageKey = getStageKey(course);
    const references = await prisma.academyAcademicReference.findMany({
      where: { courseId, stageKey, verified: true },
      orderBy: [{ publicationYear: "desc" }, { title: "asc" }],
      select: { id: true, title: true, authors: true, publication: true, publicationYear: true, url: true, doi: true, sourceType: true, verifiedAt: true },
    });
    return NextResponse.json({ status: true, courseId, stageKey, references });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") {
      console.error("Academy reference table is not migrated yet; returning no verified references.");
      return NextResponse.json({ status: true, courseId: new URL(request.url).searchParams.get("courseId"), stageKey: null, references: [] });
    }
    console.error("Academy references error:", error);
    return NextResponse.json({ error: "Unable to load verified references." }, { status: 500 });
  }
}

/** Reviewers may submit source records, but submissions remain unverified until separately checked. */
export async function POST(request: Request) {
  try {
    const access = await getAcademyReviewer();
    if (access.response || !access.user) {
      return NextResponse.json({ error: access.response?.error ?? "Reviewer access required." }, { status: access.response?.status ?? 403 });
    }
    const body = await request.json().catch(() => null);
    const courseId = typeof body?.courseId === "string" ? body.courseId.trim() : "";
    const course = findAcademyCourse(courseId);
    if (!course || !course.published) return NextResponse.json({ error: "Published course not found." }, { status: 404 });
    const title = typeof body?.title === "string" ? body.title.trim().slice(0, 300) : "";
    const authors = typeof body?.authors === "string" ? body.authors.trim().slice(0, 500) : "";
    const publication = typeof body?.publication === "string" ? body.publication.trim().slice(0, 500) : "";
    const url = typeof body?.url === "string" ? body.url.trim().slice(0, 2000) : "";
    const doi = typeof body?.doi === "string" ? body.doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").slice(0, 200) : "";
    const sourceType = typeof body?.sourceType === "string" ? body.sourceType.trim().toUpperCase() : "";
    const publicationYear = body?.publicationYear == null ? null : Number(body.publicationYear);
    if (!title || !authors || !publication || (!url && !doi) || (url && !validHttpsUrl(url)) ||
        (doi && !/^10\.\d{4,9}\/[\S]+$/i.test(doi)) || !sourceTypes.has(sourceType) ||
        (publicationYear !== null && (!Number.isInteger(publicationYear) || publicationYear < 1800 || publicationYear > new Date().getFullYear() + 1))) {
      return NextResponse.json({ error: "Provide a title, author, publication, HTTPS URL or valid DOI, source type and a valid optional publication year." }, { status: 400 });
    }
    const stageKey = getStageKey(course);
    const reference = await prisma.academyAcademicReference.create({
      data: {
        courseId,
        stageKey,
        title,
        authors,
        publication,
        publicationYear,
        url: url || null,
        doi: doi || null,
        sourceType,
        verified: false,
      },
      select: { id: true, courseId: true, stageKey: true, title: true, verified: true, createdAt: true },
    });
    return NextResponse.json({
      status: true,
      reference,
      message: "Source submitted for independent verification. It is not visible to learners and does not count toward academic approval until a reviewer verifies it.",
    }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This source title is already registered for this course and stage." }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") {
      return NextResponse.json({ error: "The academic references table is not available. No source record was saved." }, { status: 503 });
    }
    console.error("Academy reference submission error:", error);
    return NextResponse.json({ error: "Unable to submit the academic reference." }, { status: 500 });
  }
}

/** Only an allowlisted academic reviewer can mark a source verified, with a documented check. */
export async function PATCH(request: Request) {
  try {
    const access = await getAcademyReviewer();
    if (access.response || !access.user) {
      return NextResponse.json({ error: access.response?.error ?? "Reviewer access required." }, { status: access.response?.status ?? 403 });
    }
    const body = await request.json().catch(() => null);
    const referenceId = typeof body?.referenceId === "string" ? body.referenceId.trim() : "";
    const verificationNotes = typeof body?.verificationNotes === "string" ? body.verificationNotes.trim().slice(0, 5000) : "";
    if (!referenceId || verificationNotes.length < 80) {
      return NextResponse.json({ error: "A reference ID and at least 80 characters of verification notes are required." }, { status: 400 });
    }
    const existing = await prisma.academyAcademicReference.findUnique({ where: { id: referenceId } });
    if (!existing) return NextResponse.json({ error: "Academic reference not found." }, { status: 404 });
    if (!existing.url && !existing.doi) return NextResponse.json({ error: "A source URL or DOI is required before verification." }, { status: 409 });
    const reference = await prisma.academyAcademicReference.update({
      where: { id: referenceId },
      data: {
        verified: true,
        verifiedBy: access.user.email.toLowerCase(),
        verifiedAt: new Date(),
        verificationNotes,
      },
      select: { id: true, courseId: true, stageKey: true, title: true, verified: true, verifiedBy: true, verifiedAt: true },
    });
    return NextResponse.json({ status: true, reference });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") {
      return NextResponse.json({ error: "The academic references table is not available. No verification was recorded." }, { status: 503 });
    }
    console.error("Academy reference verification error:", error);
    return NextResponse.json({ error: "Unable to verify the academic reference." }, { status: 500 });
  }
}
