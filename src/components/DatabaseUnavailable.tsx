import Link from "next/link";

type Props = {
  detail?: string;
};

export function DatabaseUnavailable({ detail }: Props) {
  return (
    <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
      <div className="glass-panel border-amber-500/20 p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400/90">
          Database connection
        </p>
        <h1 className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
          Cannot connect to MySQL
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          The app is running, but MySQL rejected the login in your{" "}
          <code className="rounded bg-slate-950/80 px-1.5 py-0.5 text-xs text-sky-200/90">
            .env
          </code>{" "}
          file. Using <strong className="text-slate-300">XAMPP</strong>? Start{" "}
          <strong className="text-slate-300">MySQL</strong> in the XAMPP Control
          Panel and use{" "}
          <code className="text-sky-200/90">mysql://root@localhost:3306/lms</code>{" "}
          unless you set a root password in phpMyAdmin.
        </p>
        {detail ? (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs text-red-200/90">
            {detail}
          </pre>
        ) : null}
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm text-slate-400">
          <li>
            Open <strong className="text-slate-300">XAMPP Control Panel</strong>{" "}
            and click <strong className="text-slate-300">Start</strong> next to
            MySQL (Apache is optional for this app).
          </li>
          <li>
            Open{" "}
            <code className="text-sky-200/90">.env</code> — XAMPP default (no
            password):
            <pre className="mt-2 overflow-x-auto rounded-lg border border-white/10 bg-slate-950/80 p-3 text-xs text-slate-300">
              {`DATABASE_URL="mysql://root@localhost:3306/lms"`}
            </pre>
            If you set a root password in phpMyAdmin, add it after{" "}
            <code className="text-sky-200/90">root:</code>
          </li>
          <li>
            In phpMyAdmin (<code className="text-sky-200/90">http://localhost/phpmyadmin</code>
            ), create database{" "}
            <code className="text-sky-200/90">lms</code> or run:{" "}
            <code className="text-sky-200/90">
              CREATE DATABASE IF NOT EXISTS lms;
            </code>
          </li>
          <li>
            Apply schema and seed:
            <pre className="mt-2 overflow-x-auto rounded-lg border border-white/10 bg-slate-950/80 p-3 text-xs text-slate-300">
              npm run db:deploy{"\n"}npm run db:seed
            </pre>
          </li>
          <li>Restart: npm run dev</li>
        </ol>
        <p className="mt-6 text-xs text-slate-500">
          Verify: <code className="text-slate-400">npm run db:check</code>
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/login" className="btn-secondary">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
