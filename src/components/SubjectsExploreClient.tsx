"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type ExploreSubject = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  sectionCount: number;
  lessonCount: number;
};

type Props = {
  subjects: ExploreSubject[];
};

export function SubjectsExploreClient({ subjects }: Props) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        (s.description?.toLowerCase().includes(q) ?? false),
    );
  }, [subjects, query]);

  return (
    <div className="animate-fade-up space-y-10">
      <header className="space-y-6 border-b border-white/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400/80">
          Dashboard
        </p>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Explore Courses
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Stream-style courses with ordered lessons, saved progress, and a
              layout tuned for focus — pick a track and continue learning.
            </p>
          </div>
          <div className="w-full shrink-0 lg:max-w-md">
            <label htmlFor="subject-search" className="sr-only">
              Search courses
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                aria-hidden
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4"
                >
                  <path
                    fillRule="evenodd"
                    d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.329 3.328a1 1 0 01-1.414 1.414l-3.328-3.329A7 7 0 012 9z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <input
                id="subject-search"
                type="search"
                autoComplete="off"
                placeholder="Search courses…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input-pro mt-0 w-full pl-10"
              />
            </div>
          </div>
        </div>
      </header>

      {subjects.length === 0 ? (
        <div className="glass-panel max-w-lg p-6 text-sm text-slate-400">
          No enrolled courses yet. Run{" "}
          <code className="rounded-lg border border-white/10 bg-slate-950/80 px-2 py-0.5 font-mono text-xs text-sky-200/90">
            npm run db:seed
          </code>{" "}
          or sign in again to sync enrollments.
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel max-w-lg p-6 text-sm text-slate-400">
          No courses match{" "}
          <span className="font-medium text-slate-200">
            &ldquo;{query.trim()}&rdquo;
          </span>
          . Try a different keyword.
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s, i) => (
            <li
              key={s.id}
              className="animate-fade-up"
              style={{ animationDelay: `${80 + i * 50}ms` }}
            >
              <Link
                href={`/subjects/${s.slug}`}
                className="glass-panel glass-panel-hover group relative flex h-full flex-col overflow-hidden p-6"
              >
                <span
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-sky-500/5 via-transparent to-indigo-500/5 opacity-0 transition duration-500 group-hover:opacity-100"
                  aria-hidden
                />
                <h2 className="font-display relative text-lg font-semibold text-white transition group-hover:text-sky-100 sm:text-xl">
                  {s.title}
                </h2>
                {s.description ? (
                  <p className="relative mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
                    {s.description}
                  </p>
                ) : null}
                <p className="relative mt-5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>{s.sectionCount} sections</span>
                  <span>{s.lessonCount} videos</span>
                </p>
                <p className="relative mt-4 text-sm font-medium text-sky-400/90 transition group-hover:text-sky-300">
                  Open overview →
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
