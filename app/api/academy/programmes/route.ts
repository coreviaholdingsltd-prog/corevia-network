import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAcademyUser } from "@/lib/academy-auth";
import { ACADEMY_COURSES } from "@/lib/academy-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read-only parent-programme view. Original stage course IDs and all learner
// records remain authoritative; this endpoint only aggregates their status.
export async function GET() {
  try {
    const stages = ACADEMY_COURSES
      .filter((course) => course.published && course.isProgrammeStage && course.pathwayId)
      .sort((a, b) =>
        (a.pathwayId ?? "").localeCompare(b.pathwayId ?? "") ||
        (a.programmeOrder ?? 0) - (b.programmeOrder ?? 0),
      );

    const user = await getAcademyUser();
    const enrollments = user
      ? await prisma.academyEnrollment.findMany({
          where: {
            userId: user.id,
            courseId: { in: stages.map((course) => course.id) },
          },
          include: {
            lessonProgress: { select: { lessonId: true } },
            attempts: { orderBy: { createdAt: "desc" }, take: 1, select: { passed: true, score: true } },
            completion: { select: { issuedAt: true, certificateCode: true } },
            payments: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
          },
        })
      : [];

    const byCourseId = new Map(enrollments.map((item) => [item.courseId, item]));
    const programmes = new Map<string, typeof stages>();

    for (const stage of stages) {
      const key = stage.pathwayId!;
      const group = programmes.get(key) ?? [];
      group.push(stage);
      programmes.set(key, group);
    }

    const result = Array.from(programmes.entries()).map(([programmeId, programmeStages]) => {
      const stageResults = programmeStages.map((course) => {
        const enrollment = byCourseId.get(course.id);
        const completedLessons = enrollment?.lessonProgress.length ?? 0;
        const totalLessons = course.lessons.length;
        return {
          courseId: course.id,
          title: course.title,
          level: course.programmeLevel ?? course.level,
          order: course.programmeOrder ?? 0,
          prerequisiteCourseId: course.prerequisiteCourseId ?? null,
          priceKsh: course.priceKsh,
          totalLessons,
          enrollmentStatus: enrollment?.status ?? "NOT_ENROLLED",
          completedLessons,
          progressPercent: totalLessons ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0,
          latestAssessment: enrollment?.attempts[0]
            ? { passed: enrollment.attempts[0].passed, score: enrollment.attempts[0].score }
            : null,
          completion: enrollment?.completion
            ? { issuedAt: enrollment.completion.issuedAt, certificateCode: enrollment.completion.certificateCode }
            : null,
          paymentPending: enrollment?.payments[0]?.status === "PENDING",
        };
      });

      const source = ACADEMY_COURSES.find((course) => course.id === programmeId);
      const completedStageCount = stageResults.filter((stage) => stage.enrollmentStatus === "COMPLETED").length;
      const activeStageCount = stageResults.filter((stage) => stage.enrollmentStatus === "ACTIVE").length;
      const completedLessons = stageResults.reduce((sum, stage) => sum + stage.completedLessons, 0);
      const totalLessons = stageResults.reduce((sum, stage) => sum + stage.totalLessons, 0);

      return {
        programmeId,
        title: source?.title ?? programmeId,
        category: source?.category ?? programmeStages[0]?.category ?? "Academy",
        stageCount: stageResults.length,
        completedStageCount,
        activeStageCount,
        totalLessons,
        completedLessons,
        progressPercent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
        stages: stageResults,
      };
    });

    return NextResponse.json({
      status: true,
      view: "READ_ONLY_AGGREGATION",
      programmes: result,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Academy programme aggregation error:", error);
    return NextResponse.json(
      { error: "Unable to load Academy programme progress." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
