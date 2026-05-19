"use client";

type Props = {
  recipientName: string;
  courseTitle: string;
  issuedAtIso: string;
  quizScorePercent: number;
  quizRemark: string;
  quizCorrect: number;
  quizTotal: number;
};

export function CertificateView({
  recipientName,
  courseTitle,
  issuedAtIso,
  quizScorePercent,
  quizRemark,
  quizCorrect,
  quizTotal,
}: Props) {
  const issued = new Date(issuedAtIso);

  return (
    <div className="certificate-print mx-auto max-w-3xl">
      <div className="glass-panel relative overflow-hidden border-2 border-sky-500/30 bg-gradient-to-b from-slate-900/90 to-slate-950/95 p-10 shadow-glow sm:p-14">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl"
          aria-hidden
        />
        <p className="text-center text-xs font-bold uppercase tracking-[0.35em] text-sky-400/90">
          ProLearner
        </p>
        <p className="mt-3 text-center text-sm font-semibold uppercase tracking-widest text-slate-400">
          Certificate of completion
        </p>
        <h1 className="font-display mt-10 text-center text-3xl font-bold text-white sm:text-4xl">
          {recipientName}
        </h1>
        <p className="mt-6 text-center text-base leading-relaxed text-slate-300">
          has successfully completed all lessons in
        </p>
        <p className="font-display mt-4 text-center text-2xl font-semibold text-sky-200 sm:text-3xl">
          {courseTitle}
        </p>
        <div className="mt-10 rounded-xl border border-white/10 bg-slate-950/40 px-6 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Course quiz
          </p>
          <p className="font-display mt-2 text-3xl font-bold tabular-nums text-sky-300">
            {quizScorePercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {quizCorrect} of {quizTotal} questions correct
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            <span className="font-semibold text-slate-200">Remark: </span>
            {quizRemark}
          </p>
        </div>
        <div className="mt-14 flex flex-col items-center gap-2 border-t border-white/10 pt-10 text-center text-sm text-slate-500">
          <p>
            Issued on{" "}
            <time dateTime={issued.toISOString()}>
              {issued.toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary"
        >
          Print / Save as PDF
        </button>
        <p className="w-full text-center text-xs text-slate-500">
          Use your browser print dialog and choose &ldquo;Save as PDF&rdquo; to
          download.
        </p>
      </div>
    </div>
  );
}
