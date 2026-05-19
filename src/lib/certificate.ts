import { prisma } from "@/lib/prisma";
import {
  flattenVideos,
  type SectionWithVideos,
} from "@/lib/video-order";

export type CertificateData = {
  recipientName: string;
  courseTitle: string;
  issuedAt: Date;
  quizScorePercent: number;
  quizRemark: string;
  quizCorrect: number;
  quizTotal: number;
};

export type CertificateGateResult =
  | { ok: true; data: CertificateData }
  | {
      ok: false;
      reason:
        | "not_found"
        | "not_enrolled"
        | "incomplete"
        | "no_name"
        | "quiz_required";
    };

/**
 * Certificate requires: enrollment, profile name, all lessons completed,
 * and a submitted course quiz (remark reflects quiz score).
 */
export async function getCertificateGate(
  subjectSlug: string,
  userId: string,
): Promise<CertificateGateResult> {
  const subject = await prisma.subject.findUnique({
    where: { slug: subjectSlug },
    include: {
      enrollments: { where: { userId }, select: { id: true } },
      sections: {
        orderBy: { order: "asc" },
        include: { videos: { orderBy: { order: "asc" } } },
      },
    },
  });

  if (!subject) return { ok: false, reason: "not_found" };
  if (subject.enrollments.length === 0) {
    return { ok: false, reason: "not_enrolled" };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  const recipientName = user?.name?.trim();
  if (!recipientName) return { ok: false, reason: "no_name" };

  const sections = subject.sections as SectionWithVideos[];
  const flat = flattenVideos(sections);
  const videoIds = flat.map((v) => v.id);
  if (videoIds.length === 0) return { ok: false, reason: "incomplete" };

  const rows = await prisma.videoProgress.findMany({
    where: {
      userId,
      videoId: { in: videoIds },
      completed: true,
    },
    select: { videoId: true, updatedAt: true },
  });
  if (rows.length !== videoIds.length) {
    return { ok: false, reason: "incomplete" };
  }

  const quizAttempt = await prisma.quizAttempt.findUnique({
    where: {
      userId_subjectId: { userId, subjectId: subject.id },
    },
  });
  if (!quizAttempt) {
    return { ok: false, reason: "quiz_required" };
  }

  const lessonIssuedAt = rows.reduce(
    (max, r) => (r.updatedAt > max ? r.updatedAt : max),
    rows[0]!.updatedAt,
  );
  const issuedAt =
    quizAttempt.submittedAt > lessonIssuedAt
      ? quizAttempt.submittedAt
      : lessonIssuedAt;

  return {
    ok: true,
    data: {
      recipientName,
      courseTitle: subject.title,
      issuedAt,
      quizScorePercent: quizAttempt.scorePercent,
      quizRemark: quizAttempt.remark,
      quizCorrect: quizAttempt.correctCount,
      quizTotal: quizAttempt.totalCount,
    },
  };
}
