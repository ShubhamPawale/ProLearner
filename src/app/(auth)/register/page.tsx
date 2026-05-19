"use client";

import { AuthShell } from "@/components/auth/AuthShell";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

function formatFieldErrors(err: Record<string, string[] | undefined>) {
  const parts = Object.entries(err).flatMap(([key, msgs]) =>
    msgs?.length ? `${key}: ${msgs.join(", ")}` : [],
  );
  return parts.length ? parts.join(" · ") : "Please check the form.";
}

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        name: name.trim(),
      }),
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
        setError("Registration failed");
      }
      return;
    }
    router.push("/subjects");
    router.refresh();
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Join ProLearner — add your full name, email, and a password (8+ characters)."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="name"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={1}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-pro"
          />
        </div>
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
            autoComplete="new-password"
            required
            minLength={8}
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
          {pending ? "Creating…" : "Register"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-sky-300 underline-offset-4 transition hover:text-sky-200 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
