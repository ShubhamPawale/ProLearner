"use client";

import { AuthShell } from "@/components/auth/AuthShell";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function formatFieldErrors(err: Record<string, string[] | undefined>) {
  const parts = Object.entries(err).flatMap(([key, msgs]) =>
    msgs?.length ? `${key}: ${msgs.join(", ")}` : [],
  );
  return parts.length ? parts.join(" · ") : "Please check the form.";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const sessionExpired = searchParams.get("reason") === "session_expired";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setPending(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as {
        error?: string | Record<string, string[] | undefined>;
      };
      if (typeof data.error === "string") {
        setError(data.error);
      } else if (data.error && typeof data.error === "object") {
        setError(formatFieldErrors(data.error));
      } else {
        setError("Sign in failed");
      }
      return;
    }
    const from = searchParams.get("from");
    const safe =
      from &&
      from.startsWith("/") &&
      !from.startsWith("//") &&
      !from.startsWith("/login") &&
      !from.startsWith("/register");
    router.push(safe ? from : "/subjects");
    router.refresh();
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back to ProLearner — pick up where you left off."
    >
      {sessionExpired ? (
        <p className="mb-4 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2.5 text-center text-sm text-amber-100/90">
          Your session expired (often after re-seeding the database). Sign in
          again — demo: learner@example.com / password123
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-pro"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-pro"
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2.5 text-center text-sm text-red-200"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="btn-primary flex w-full disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Continue"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        No account?{" "}
        <Link
          href="/register"
          className="font-semibold text-sky-300 underline-offset-4 transition hover:text-sky-200 hover:underline"
        >
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}

function LoginFallback() {
  return (
    <AuthShell title="Sign in" subtitle="Loading…">
      <div className="h-40 animate-pulse rounded-xl bg-slate-800/60" />
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
