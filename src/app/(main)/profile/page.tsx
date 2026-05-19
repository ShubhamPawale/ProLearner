import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      email: true,
      name: true,
      createdAt: true,
      _count: { select: { progress: { where: { completed: true } } } },
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-10">
      <header className="border-b border-white/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400/80">
          Account
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Profile
        </h1>
        <p className="mt-2 text-sm text-slate-400 sm:text-base">
          Your ProLearner identity and learning snapshot.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="glass-panel p-5 sm:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Email
          </p>
          <p className="mt-1 break-all text-lg font-medium text-white">
            {user.email}
          </p>
        </div>
        <div className="glass-panel p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Name
          </p>
          <p className="mt-1 text-lg font-medium text-slate-100">
            {user.name ?? "—"}
          </p>
        </div>
        <div className="glass-panel p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Videos completed
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums text-sky-300">
            {user._count.progress}
          </p>
        </div>
        <div className="glass-panel p-5 sm:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Member since
          </p>
          <p className="mt-1 text-lg font-medium text-slate-200">
            {user.createdAt.toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
