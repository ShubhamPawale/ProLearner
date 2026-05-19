import type { Section, Subject, Video } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  computeUnlockFlags,
  flattenVideos,
  type SectionWithVideos,
} from "@/lib/video-order";

export type CurriculumVideo = {
  id: string;
  title: string;
  /** Empty when the lesson is locked (stream id not exposed over the API). */
  youtubeId: string;
  order: number;
  unlocked: boolean;
  completed: boolean;
  /** Last saved playback position in whole seconds (server + PATCH). */
  lastPositionSeconds: number;
};

export type CurriculumSection = {
  id: string;
  title: string;
  order: number;
  videos: CurriculumVideo[];
};

export type SubjectProgressSummary = {
  completionPercent: number;
  completedLessons: number;
  totalLessons: number;
  nextLesson: { id: string; title: string } | null;
};

export type QuizAttemptSummary = {
  scorePercent: number;
  remark: string;
  correctCount: number;
  totalCount: number;
};

export type SubjectQuizSummary = {
  questionCount: number;
  attempt: QuizAttemptSummary | null;
};

export type SubjectCurriculumPayload = {
  subject: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
  };
  sections: CurriculumSection[];
  progress: SubjectProgressSummary;
  quiz: SubjectQuizSummary;
};

type SubjectWithNested = Subject & {
  sections: (Section & { videos: Video[] })[];
};

export function buildSubjectCurriculumPayload(
  subject: SubjectWithNested,
  progressRows: {
    videoId: string;
    completed: boolean;
    lastPositionSeconds: number;
  }[],
  quiz: SubjectQuizSummary = { questionCount: 0, attempt: null },
): SubjectCurriculumPayload {
  const sections = subject.sections as SectionWithVideos[];
  const flat = flattenVideos(sections);
  const videoIds = flat.map((v) => v.id);

  const completedMap = new Map(
    progressRows.map((p) => [p.videoId, p.completed]),
  );
  const positionMap = new Map(
    progressRows.map((p) => [p.videoId, p.lastPositionSeconds]),
  );
  const unlocked = computeUnlockFlags(videoIds, completedMap);

  const curriculumSections: CurriculumSection[] = [...sections]
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      id: s.id,
      title: s.title,
      order: s.order,
      videos: [...s.videos]
        .sort((a, b) => a.order - b.order)
        .map((v) => {
          const isUnlocked = unlocked[v.id] ?? false;
          return {
            id: v.id,
            title: v.title,
            youtubeId: isUnlocked ? v.youtubeId : "",
            order: v.order,
            unlocked: isUnlocked,
            completed: completedMap.get(v.id) === true,
            lastPositionSeconds: positionMap.get(v.id) ?? 0,
          };
        }),
    }));

  return {
    subject: {
      id: subject.id,
      title: subject.title,
      slug: subject.slug,
      description: subject.description,
    },
    sections: curriculumSections,
    progress: subjectProgressFromSections(curriculumSections),
    quiz,
  };
}

async function quizSummaryForSubject(
  subjectId: string,
  userId: string,
): Promise<SubjectQuizSummary> {
  const [questionCount, attempt] = await Promise.all([
    prisma.quizQuestion.count({ where: { subjectId } }),
    prisma.quizAttempt.findUnique({
      where: {
        userId_subjectId: { userId, subjectId },
      },
      select: {
        scorePercent: true,
        remark: true,
        correctCount: true,
        totalCount: true,
      },
    }),
  ]);
  return { questionCount, attempt };
}

async function progressForVideos(userId: string, videoIds: string[]) {
  if (videoIds.length === 0) return [];
  return prisma.videoProgress.findMany({
    where: { userId, videoId: { in: videoIds } },
    select: { videoId: true, completed: true, lastPositionSeconds: true },
  });
}

/** GET /api/subjects/[slug] — upserts enrollment (lazy open). */
export async function getSubjectCurriculumForApi(
  slug: string,
  userId: string,
): Promise<SubjectCurriculumPayload | null> {
  const subject = await prisma.subject.findUnique({
    where: { slug },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { videos: { orderBy: { order: "asc" } } },
      },
    },
  });

  if (!subject) return null;

  await prisma.enrollment.upsert({
    where: {
      userId_subjectId: { userId, subjectId: subject.id },
    },
    create: { userId, subjectId: subject.id },
    update: {},
  });

  const sections = subject.sections as SectionWithVideos[];
  const flat = flattenVideos(sections);
  const progressRows = await progressForVideos(
    userId,
    flat.map((v) => v.id),
  );
  const quiz = await quizSummaryForSubject(subject.id, userId);

  return buildSubjectCurriculumPayload(subject, progressRows, quiz);
}

/** Subject detail page — only subjects the user is already enrolled in. */
export async function getSubjectCurriculumForPage(
  slug: string,
  userId: string,
): Promise<SubjectCurriculumPayload | null> {
  const subject = await prisma.subject.findFirst({
    where: {
      slug,
      enrollments: { some: { userId } },
    },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { videos: { orderBy: { order: "asc" } } },
      },
    },
  });

  if (!subject) return null;

  const sections = subject.sections as SectionWithVideos[];
  const flat = flattenVideos(sections);
  const progressRows = await progressForVideos(
    userId,
    flat.map((v) => v.id),
  );
  const quiz = await quizSummaryForSubject(subject.id, userId);

  return buildSubjectCurriculumPayload(subject, progressRows, quiz);
}

export function curriculumStats(sections: CurriculumSection[]) {
  const videos = sections.flatMap((s) => s.videos);
  const total = videos.length;
  const completed = videos.filter((v) => v.completed).length;
  const next = videos.find((v) => v.unlocked && !v.completed);
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, next, pct };
}

export function subjectProgressFromSections(
  sections: CurriculumSection[],
): SubjectProgressSummary {
  const { total, completed, next, pct } = curriculumStats(sections);
  return {
    completionPercent: pct,
    completedLessons: completed,
    totalLessons: total,
    nextLesson: next ? { id: next.id, title: next.title } : null,
  };
}

/** Optimistic merge after PATCH `last_position_seconds` (sidebar + header %). */
export function mergeVideoLastPosition(
  payload: SubjectCurriculumPayload,
  videoId: string,
  lastPositionSeconds: number,
): SubjectCurriculumPayload {
  const sections = payload.sections.map((section) => ({
    ...section,
    videos: section.videos.map((v) =>
      v.id === videoId
        ? {
            ...v,
            lastPositionSeconds: Math.max(
              v.lastPositionSeconds,
              lastPositionSeconds,
            ),
          }
        : v,
    ),
  }));
  return {
    ...payload,
    sections,
    progress: subjectProgressFromSections(sections),
  };
}
