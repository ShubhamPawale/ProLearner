"use client";

import Link from "next/link";
import { useState } from "react";
import { CurriculumSidebar } from "@/components/CurriculumSidebar";
import type { SubjectCurriculumPayload } from "@/lib/subject-payload";

type Props = {
  payload: SubjectCurriculumPayload;
};

export function SubjectDetailClient({ payload }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { subject, sections, progress, quiz } = payload;
  const firstUnlocked = sections
    .flatMap((s) => [...s.videos].sort((a, b) => a.order - b.order))
    .find((v) => v.unlocked);

  const lessonsComplete =
    progress.totalLessons > 0 &&
    progress.completedLessons === progress.totalLessons;
  const quizSubmitted = quiz.attempt !== null;
  const certificateEarned = lessonsComplete && quizSubmitted;

  return (
    <div className="animate-fade-up space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/subjects" className="link-breadcrumb">
              Courses
            </Link>
            <span className="text-slate-600" aria-hidden>
              /
            </span>
            <span className="truncate text-xs font-semibold uppercase tracking-wider text-slate-600">
              Overview
            </span>
          </div>
          <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {subject.title}
          </h1>
          {subject.description ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              {subject.description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="btn-secondary shrink-0 rounded-xl px-4 py-2 text-sm lg:hidden"
          onClick={() => setSidebarOpen(true)}
          aria-expanded={sidebarOpen}
        >
          Curriculum
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="glass-panel px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Progress
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
            {progress.completionPercent}%
            <span className="ml-2 text-sm font-normal text-slate-500">
              ({progress.completedLessons}/{progress.totalLessons} lessons)
            </span>
          </p>
        </div>
        {progress.nextLesson ? (
          <Link
            href={`/learn/${subject.slug}?v=${progress.nextLesson.id}`}
            className="btn-primary"
          >
            Continue: {progress.nextLesson.title}
          </Link>
        ) : firstUnlocked ? (
          <Link
            href={`/learn/${subject.slug}?v=${firstUnlocked.id}`}
            className="btn-primary"
          >
            Start learning
          </Link>
        ) : null}
        <Link href={`/learn/${subject.slug}`} className="btn-secondary">
          Open player
        </Link>
        {lessonsComplete ? (
          quizSubmitted ? (
            <Link
              href={`/quiz/${subject.slug}`}
              className="btn-secondary"
            >
              View quiz result ({quiz.attempt!.scorePercent}%)
            </Link>
          ) : quiz.questionCount >= 15 ? (
            <Link href={`/quiz/${subject.slug}`} className="btn-primary">
              Take course quiz
            </Link>
          ) : null
        ) : (
          <button
            type="button"
            disabled
            aria-disabled
            title="Complete every lesson before taking the quiz"
            className="cursor-not-allowed rounded-xl border border-white/10 bg-slate-800/30 px-5 py-2.5 text-sm font-semibold text-slate-500 opacity-70"
          >
            Quiz (finish lessons first)
          </button>
        )}
        <div className="flex min-w-[10rem] flex-col gap-1.5 sm:min-w-[12rem]">
          {certificateEarned ? (
            <Link
              href={`/certificate/${subject.slug}`}
              className="btn-primary text-center"
            >
              Generate certificate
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
              className="cursor-not-allowed rounded-xl border border-white/10 bg-slate-800/30 px-5 py-2.5 text-center text-sm font-semibold text-slate-500 opacity-70 shadow-inner"
            >
              Generate certificate
            </button>
          )}
          {!certificateEarned ? (
            <p className="max-w-[14rem] text-[11px] leading-snug text-slate-500">
              {!lessonsComplete
                ? "Complete all lessons, then take the quiz."
                : "Take the course quiz to unlock your certificate."}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:items-start">
        <CurriculumSidebar
          subjectSlug={subject.slug}
          sections={sections}
          currentVideoId={null}
          variant="detail"
          mobileOpen={sidebarOpen}
          onMobileClose={() => setSidebarOpen(false)}
        />
        <div className="glass-panel min-w-0 p-6 lg:p-8">
          <h2 className="font-display text-base font-semibold text-slate-100">
            About this track
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Lessons unlock in order. Use{" "}
            <strong className="font-semibold text-sky-300/90">Curriculum</strong>{" "}
            on small screens to jump between sections. Completed lessons show a
            checkmark; locked lessons stay disabled until the previous one is
            finished.
          </p>
        </div>
      </div>
    </div>
  );
}
