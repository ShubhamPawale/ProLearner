"use client";

import Link from "next/link";
import {
  subjectProgressFromSections,
  type CurriculumSection,
} from "@/lib/subject-payload";

type Props = {
  subjectSlug: string;
  sections: CurriculumSection[];
  currentVideoId: string | null;
  variant: "learn" | "detail";
  onVideoSelect?: (videoId: string) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

function StatusBadge({
  unlocked,
  completed,
  lastPositionSeconds,
}: {
  unlocked: boolean;
  completed: boolean;
  lastPositionSeconds: number;
}) {
  if (!unlocked) {
    return (
      <span
        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-600/80 bg-slate-900/80 text-slate-500"
        title="Locked — complete the previous lesson first"
        aria-label="Locked"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          className="h-3 w-3"
          fill="currentColor"
          aria-hidden
        >
          <path d="M11 7V5a3 3 0 0 0-6 0v2H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-1zm-1 0H6V5a2 2 0 1 1 4 0v2z" />
        </svg>
      </span>
    );
  }
  if (completed) {
    return (
      <span
        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs text-emerald-300 ring-1 ring-emerald-400/25"
        title="Completed"
        aria-label="Completed"
      >
        ✓
      </span>
    );
  }
  if (lastPositionSeconds >= 3) {
    return (
      <span
        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-[10px] text-amber-200"
        title="In progress"
        aria-label="In progress"
      >
        ▸
      </span>
    );
  }
  return (
    <span
      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-600/60 text-[10px] text-slate-500"
      title="Not started"
      aria-hidden
    >
      ○
    </span>
  );
}

export function CurriculumSidebar({
  subjectSlug,
  sections,
  currentVideoId,
  variant,
  onVideoSelect,
  mobileOpen = false,
  onMobileClose,
}: Props) {
  const orderedSections = [...sections].sort((a, b) => a.order - b.order);
  const progressSummary = subjectProgressFromSections(orderedSections);

  let globalOrder = 0;
  const curriculumBlocks = orderedSections.map((section) => ({
    section,
    rows: [...section.videos]
      .sort((a, b) => a.order - b.order)
      .map((v) => {
        globalOrder += 1;
        return { video: v, globalOrder };
      }),
  }));

  const renderRow = (
    v: (typeof curriculumBlocks)[0]["rows"][0]["video"],
    globalOrder: number,
  ) => {
    const active = v.id === currentVideoId;
    const rowClass = `flex w-full items-start gap-2 rounded-xl px-2.5 py-2.5 text-left text-sm transition duration-200 ease-smooth ${
      active
        ? "bg-sky-500/15 text-white shadow-[inset_0_0_0_1px_rgba(56,189,248,0.28)] ring-1 ring-sky-400/35"
        : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
    } ${!v.unlocked ? "cursor-not-allowed opacity-45 hover:bg-transparent hover:text-slate-400" : ""}`;

    const orderLabel = (
      <span className="mt-0.5 w-6 shrink-0 text-right text-[11px] tabular-nums text-slate-600">
        {globalOrder}.
      </span>
    );

    if (variant === "detail") {
      if (!v.unlocked) {
        return (
          <div key={v.id} className={rowClass}>
            {orderLabel}
            <StatusBadge
              unlocked={v.unlocked}
              completed={v.completed}
              lastPositionSeconds={v.lastPositionSeconds}
            />
            <span className="min-w-0 leading-snug">{v.title}</span>
          </div>
        );
      }
      return (
        <Link
          key={v.id}
          href={`/learn/${subjectSlug}?v=${v.id}`}
          className={rowClass}
          onClick={() => onMobileClose?.()}
        >
          {orderLabel}
          <StatusBadge
            unlocked={v.unlocked}
            completed={v.completed}
            lastPositionSeconds={v.lastPositionSeconds}
          />
          <span className="min-w-0 leading-snug">{v.title}</span>
        </Link>
      );
    }

    return (
      <button
        key={v.id}
        type="button"
        disabled={!v.unlocked}
        onClick={() => {
          if (v.unlocked) onVideoSelect?.(v.id);
        }}
        className={rowClass}
      >
        {orderLabel}
        <StatusBadge
          unlocked={v.unlocked}
          completed={v.completed}
          lastPositionSeconds={v.lastPositionSeconds}
        />
        <span className="min-w-0 leading-snug">{v.title}</span>
      </button>
    );
  };

  const navInner = (
    <nav className="space-y-6" aria-label="Course curriculum">
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-sky-400/85">
          Curriculum
        </h2>
        <p className="mt-1.5 text-[11px] tabular-nums text-slate-500">
          {progressSummary.completionPercent}% complete ·{" "}
          {progressSummary.completedLessons}/{progressSummary.totalLessons}{" "}
          lessons
        </p>
      </div>
      {curriculumBlocks.map(({ section, rows }) => (
        <div key={section.id}>
          <p className="mb-2 text-sm font-semibold text-slate-200">
            {section.title}
          </p>
          <ol className="space-y-0.5 border-l border-white/10 pl-3">
            {rows.map(({ video, globalOrder }) => (
              <li key={video.id}>{renderRow(video, globalOrder)}</li>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-300 ease-smooth lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!mobileOpen}
        onClick={() => onMobileClose?.()}
      />

      <aside className="glass-panel hidden max-h-[calc(100vh-8rem)] overflow-y-auto overscroll-contain p-4 pr-2 lg:block">
        {navInner}
      </aside>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(20rem,90vw)] max-w-full flex-col border-r border-white/10 bg-slate-950/95 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl transition-transform duration-300 ease-smooth lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <span className="font-display text-sm font-semibold text-white">
            Lessons
          </span>
          <button
            type="button"
            onClick={() => onMobileClose?.()}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
          {navInner}
        </div>
      </aside>
    </>
  );
}
