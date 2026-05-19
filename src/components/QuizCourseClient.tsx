"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Question = {
  id: string;
  question: string;
  options: string[];
  order: number;
};

type Props = {
  subjectTitle: string;
  subjectSlug: string;
  questions: Question[];
  existingAttempt: {
    scorePercent: number;
    remark: string;
    correctCount: number;
    totalCount: number;
  } | null;
  lessonsComplete: boolean;
};

export function QuizCourseClient({
  subjectTitle,
  subjectSlug,
  questions,
  existingAttempt,
  lessonsComplete,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(existingAttempt);

  const allAnswered = useMemo(
    () => questions.every((q) => answers[q.id] !== undefined),
    [questions, answers],
  );

  async function submit() {
    if (!lessonsComplete) {
      setError("Complete all lessons before taking the quiz.");
      return;
    }
    if (!allAnswered) {
      setError("Please answer all questions.");
      return;
    }
    setError(null);
    setPending(true);
    const res = await fetch(`/api/quiz/${subjectSlug}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedIndex: answers[q.id],
        })),
      }),
    });
    setPending(false);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      scorePercent?: number;
      remark?: string;
      correctCount?: number;
      totalCount?: number;
    };
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "Submit failed");
      return;
    }
    setResult({
      scorePercent: data.scorePercent ?? 0,
      remark: data.remark ?? "",
      correctCount: data.correctCount ?? 0,
      totalCount: data.totalCount ?? questions.length,
    });
  }

  if (result) {
    const certReady = lessonsComplete;
    return (
      <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
        <div className="glass-panel p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400/80">
            Quiz complete
          </p>
          <h1 className="font-display mt-2 text-2xl font-bold text-white">
            {subjectTitle}
          </h1>
          <p className="mt-4 font-display text-4xl font-bold tabular-nums text-sky-300">
            {result.scorePercent}%
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {result.correctCount} / {result.totalCount} correct
          </p>
          <p className="mt-6 rounded-xl border border-white/10 bg-slate-950/50 p-4 text-sm leading-relaxed text-slate-300">
            <span className="font-semibold text-slate-200">Remark: </span>
            {result.remark}
          </p>
          <p className="mt-4 text-xs text-slate-500">
            This remark appears on your certificate.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {certReady ? (
              <Link
                href={`/certificate/${subjectSlug}`}
                className="btn-primary"
              >
                Generate certificate
              </Link>
            ) : (
              <Link
                href={`/learn/${subjectSlug}`}
                className="btn-primary"
              >
                Finish lessons first
              </Link>
            )}
            <Link
              href={`/subjects/${subjectSlug}`}
              className="btn-secondary"
            >
              Course overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/subjects" className="link-breadcrumb">
            Courses
          </Link>
          <span className="text-slate-600">/</span>
          <Link
            href={`/subjects/${subjectSlug}`}
            className="link-breadcrumb"
          >
            {subjectTitle}
          </Link>
          <span className="text-slate-600">/</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Quiz
          </span>
        </div>
        <h1 className="font-display mt-3 text-3xl font-bold text-white">
          Course quiz
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Answer all {questions.length} questions. Your score sets the remark
          on your certificate.
        </p>
        {!lessonsComplete ? (
          <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-sm text-amber-100/90">
            Complete every lesson before submitting the quiz.
          </p>
        ) : null}
      </header>

      <ol className="space-y-4">
        {questions.map((q, idx) => (
          <li key={q.id} className="glass-panel p-5">
            <p className="text-sm font-medium text-slate-200">
              {idx + 1}. {q.question}
            </p>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, optIdx) => {
                const selected = answers[q.id] === optIdx;
                return (
                  <label
                    key={optIdx}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${
                      selected
                        ? "border-sky-500/50 bg-sky-500/10 text-slate-100"
                        : "border-white/10 bg-slate-950/30 text-slate-400 hover:border-white/20"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={selected}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className="mt-1"
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3 pb-8">
        <button
          type="button"
          disabled={pending || !lessonsComplete}
          onClick={() => void submit()}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Submitting…" : "Submit quiz"}
        </button>
        <Link href={`/subjects/${subjectSlug}`} className="btn-secondary">
          Cancel
        </Link>
      </div>
    </div>
  );
}

