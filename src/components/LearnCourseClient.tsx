"use client";

import Link from "next/link";
import YouTube from "react-youtube";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { YouTubeProps } from "react-youtube";
import { CurriculumSidebar } from "@/components/CurriculumSidebar";
import {
  mergeVideoLastPosition,
  type CurriculumVideo,
  type SubjectCurriculumPayload,
} from "@/lib/subject-payload";

const PERIODIC_SAVE_MS = 5000;
/** Do not resume from the very beginning (seconds). */
const RESUME_MIN_SEC = 3;

function formatClock(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function PlayerSkeleton() {
  return (
    <div className="aspect-video w-full animate-pulse rounded-2xl bg-gradient-to-br from-slate-800/80 to-slate-900/60" />
  );
}

function flattenOrderedFromPayload(
  sections: SubjectCurriculumPayload["sections"],
) {
  const sec = [...sections].sort((a, b) => a.order - b.order);
  const out: CurriculumVideo[] = [];
  for (const s of sec) {
    out.push(...[...s.videos].sort((a, b) => a.order - b.order));
  }
  return out;
}

async function patchProgressApi(
  videoId: string,
  body: { completed?: boolean; last_position_seconds?: number },
) {
  const res = await fetch("/api/progress", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ videoId, ...body }),
  });
  return res.ok;
}

type Props = { subjectSlug: string };

export function LearnCourseClient({ subjectSlug }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<SubjectCurriculumPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const ytRef = useRef<InstanceType<typeof YouTube> | null>(null);
  const saveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentIdRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(
    () => () => {
      if (saveIntervalRef.current) {
        clearInterval(saveIntervalRef.current);
        saveIntervalRef.current = null;
      }
    },
    [],
  );

  const load = useCallback(async () => {
    const res = await fetch(`/api/subjects/${subjectSlug}`);
    if (!res.ok) {
      setError("Could not load course.");
      setLoading(false);
      return;
    }
    const json = (await res.json()) as SubjectCurriculumPayload;
    setData(json);
    setError(null);
    setLoading(false);
  }, [subjectSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const ordered = useMemo(
    () => (data ? flattenOrderedFromPayload(data.sections) : []),
    [data],
  );

  const orderedRef = useRef(ordered);
  useEffect(() => {
    orderedRef.current = ordered;
  }, [ordered]);

  const paramId = searchParams.get("v");
  const currentId = useMemo(() => {
    if (!ordered.length) return null;
    if (paramId && ordered.some((v) => v.id === paramId && v.unlocked)) {
      return paramId;
    }
    const first = ordered.find((v) => v.unlocked);
    return first?.id ?? null;
  }, [ordered, paramId]);

  useEffect(() => {
    currentIdRef.current = currentId;
  }, [currentId]);

  useEffect(() => {
    if (!currentId || !ordered.length || loading) return;
    if (paramId === currentId) return;
    const qs = new URLSearchParams(searchParams.toString());
    qs.set("v", currentId);
    router.replace(`/learn/${subjectSlug}?${qs.toString()}`, {
      scroll: false,
    });
  }, [currentId, loading, ordered.length, paramId, router, searchParams, subjectSlug]);

  const current = ordered.find((v) => v.id === currentId) ?? null;

  const lessonIndex = useMemo(
    () => (currentId ? ordered.findIndex((v) => v.id === currentId) : -1),
    [ordered, currentId],
  );
  const prevLesson =
    lessonIndex > 0 ? ordered[lessonIndex - 1] ?? null : null;
  const nextLesson =
    lessonIndex >= 0 && lessonIndex < ordered.length - 1
      ? (ordered[lessonIndex + 1] ?? null)
      : null;
  const canGoPrev = Boolean(prevLesson?.unlocked);
  const canGoNext = Boolean(nextLesson?.unlocked);

  const flushWatchPosition = useCallback(async () => {
    const id = currentIdRef.current;
    const lesson = orderedRef.current.find((v) => v.id === id);
    if (!id || !lesson?.unlocked) return;
    const internal = ytRef.current?.getInternalPlayer?.();
    if (!internal?.getCurrentTime) return;
    const sec = Math.floor(internal.getCurrentTime());
    if (sec < 0) return;
    const ok = await patchProgressApi(id, { last_position_seconds: sec });
    if (ok) {
      setData((prev) =>
        prev ? mergeVideoLastPosition(prev, id, sec) : prev,
      );
    }
  }, []);

  const startPeriodicSave = useCallback(() => {
    if (saveIntervalRef.current) clearInterval(saveIntervalRef.current);
    saveIntervalRef.current = setInterval(() => {
      void flushWatchPosition();
    }, PERIODIC_SAVE_MS);
  }, [flushWatchPosition]);

  const stopPeriodicSave = useCallback(() => {
    if (saveIntervalRef.current) {
      clearInterval(saveIntervalRef.current);
      saveIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") void flushWatchPosition();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [flushWatchPosition]);

  const onReady = useCallback((e: Parameters<NonNullable<YouTubeProps["onReady"]>>[0]) => {
    const player = e.target;
    const id = currentIdRef.current;
    const lesson = orderedRef.current.find((v) => v.id === id);
    if (!lesson?.unlocked) return;
    if (lesson.completed) return;

    const resumeSec = lesson.lastPositionSeconds;
    if (resumeSec < RESUME_MIN_SEC) return;

    const seek = () => {
      const dur = player.getDuration?.() ?? 0;
      if (dur > 0 && resumeSec >= dur - 2) return;
      player.seekTo(resumeSec, true);
    };

    seek();
    const dur0 = player.getDuration?.() ?? 0;
    if (dur0 === 0) {
      setTimeout(seek, 400);
    }
  }, []);

  const onPlay: YouTubeProps["onPlay"] = () => {
    startPeriodicSave();
  };

  const onPause: YouTubeProps["onPause"] = () => {
    stopPeriodicSave();
    void flushWatchPosition();
  };

  const handleEnded = async () => {
    stopPeriodicSave();
    await flushWatchPosition();
    const id = currentIdRef.current;
    if (!id) return;

    await patchProgressApi(id, { completed: true });

    const res = await fetch(`/api/subjects/${subjectSlug}`);
    if (!res.ok) return;
    const json = (await res.json()) as SubjectCurriculumPayload;
    setData(json);
    const flat = flattenOrderedFromPayload(json.sections);
    const idx = flat.findIndex((v) => v.id === id);
    const next = flat[idx + 1];
    if (next?.unlocked) {
      router.push(`/learn/${subjectSlug}?v=${next.id}`);
    }
  };

  const selectVideo = (videoId: string) => {
    const v = ordered.find((x) => x.id === videoId);
    if (!v?.unlocked) return;
    setSidebarOpen(false);
    router.push(`/learn/${subjectSlug}?v=${videoId}`);
  };

  const goPrev = () => {
    if (!prevLesson?.unlocked) return;
    router.push(`/learn/${subjectSlug}?v=${prevLesson.id}`);
  };

  const goNext = () => {
    if (!nextLesson?.unlocked) return;
    router.push(`/learn/${subjectSlug}?v=${nextLesson.id}`);
  };

  const youtubeOpts = useMemo(() => {
    if (!current?.unlocked) {
      return {
        width: "1280",
        height: "720",
        playerVars: { modestbranding: 1, rel: 0 as const },
      };
    }
    const startSec =
      !current.completed && current.lastPositionSeconds >= RESUME_MIN_SEC
        ? current.lastPositionSeconds
        : undefined;
    return {
      width: "1280",
      height: "720",
      playerVars: {
        modestbranding: 1,
        rel: 0 as const,
        ...(startSec && startSec >= 2 ? { start: startSec } : {}),
      },
    };
  }, [current]);

  useEffect(() => {
    stopPeriodicSave();
  }, [currentId, stopPeriodicSave]);

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="h-9 w-56 animate-pulse rounded-xl bg-slate-800/70" />
        <PlayerSkeleton />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-panel max-w-md p-6 text-sm text-slate-400">
        {error ?? "Something went wrong."}{" "}
        <Link
          href="/subjects"
          className="font-medium text-sky-400 underline-offset-4 hover:text-sky-300 hover:underline"
        >
          Back to courses
        </Link>
      </div>
    );
  }

  const lessonsComplete =
    data.progress.totalLessons > 0 &&
    data.progress.completedLessons === data.progress.totalLessons;
  const quizSubmitted = data.quiz.attempt !== null;
  const certificateEarned = lessonsComplete && quizSubmitted;

  return (
    <div className="animate-fade-up space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/subjects" className="link-breadcrumb">
              Courses
            </Link>
            <span className="text-slate-600" aria-hidden>
              /
            </span>
            <Link
              href={`/subjects/${data.subject.slug}`}
              className="link-breadcrumb max-w-[12rem] truncate sm:max-w-md"
            >
              {data.subject.title}
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {data.subject.title}
            </h1>
            <span
              className="rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold tabular-nums text-sky-200/90 shadow-glow-sm"
              title="Completed lessons in this subject"
            >
              {data.progress.completionPercent}% complete
            </span>
            <button
              type="button"
              className="btn-secondary rounded-xl px-3 py-1.5 text-xs lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-expanded={sidebarOpen}
            >
              Curriculum
            </button>
            <div className="flex min-w-0 flex-col gap-1 sm:items-start">
              {certificateEarned ? (
                <Link
                  href={`/certificate/${data.subject.slug}`}
                  className="btn-primary rounded-xl px-3 py-1.5 text-center text-xs sm:text-sm"
                >
                  Generate certificate
                </Link>
              ) : lessonsComplete && data.quiz.questionCount >= 15 ? (
                <Link
                  href={`/quiz/${data.subject.slug}`}
                  className="btn-primary rounded-xl px-3 py-1.5 text-center text-xs sm:text-sm"
                >
                  Take course quiz
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled
                  title={
                    !lessonsComplete
                      ? "Complete every lesson first"
                      : "Submit the course quiz to unlock your certificate"
                  }
                  className="cursor-not-allowed rounded-xl border border-white/10 bg-slate-800/30 px-3 py-1.5 text-center text-xs font-semibold text-slate-500 opacity-70 shadow-inner sm:text-sm"
                >
                  Generate certificate
                </button>
              )}
              {!certificateEarned ? (
                <p className="max-w-[16rem] text-[10px] leading-snug text-slate-500 sm:text-[11px]">
                  {!lessonsComplete
                    ? "Complete all lessons, then take the quiz."
                    : "Take the course quiz to unlock your certificate."}
                </p>
              ) : null}
            </div>
          </div>
          {data.subject.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
              {data.subject.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:items-start">
        <CurriculumSidebar
          subjectSlug={subjectSlug}
          sections={data.sections}
          currentVideoId={currentId}
          variant="learn"
          onVideoSelect={selectVideo}
          mobileOpen={sidebarOpen}
          onMobileClose={() => setSidebarOpen(false)}
        />

        <div className="min-w-0 space-y-5">
          {current ? (
            <>
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-card ring-1 ring-sky-500/10">
                {mounted && current.unlocked && current.youtubeId ? (
                  <YouTube
                    ref={ytRef}
                    key={current.id}
                    videoId={current.youtubeId}
                    iframeClassName="absolute left-0 top-0 h-full w-full border-0"
                    opts={youtubeOpts}
                    onReady={onReady}
                    onPlay={onPlay}
                    onPause={onPause}
                    onEnd={() => void handleEnded()}
                  />
                ) : (
                  <PlayerSkeleton />
                )}
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-white sm:text-xl">
                    {current.title}
                  </h2>
                  {current.unlocked &&
                  !current.completed &&
                  current.lastPositionSeconds >= RESUME_MIN_SEC ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Resuming from {formatClock(current.lastPositionSeconds)}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {current.completed ? (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                      Completed
                    </span>
                  ) : null}
                  <div className="flex rounded-xl border border-white/10 bg-slate-900/60 p-0.5 shadow-inner">
                    <button
                      type="button"
                      disabled={!canGoPrev}
                      onClick={goPrev}
                      className="rounded-lg px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={!canGoNext}
                      onClick={goNext}
                      className="rounded-lg px-4 py-2 text-sm font-medium text-slate-200 transition duration-200 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">No videos in this subject.</p>
          )}
        </div>
      </div>
    </div>
  );
}
