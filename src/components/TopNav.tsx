import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { getSession } from "@/lib/session";
import { LogoutButton } from "./LogoutButton";

const navLink =
  "relative text-sm font-medium text-slate-400 transition duration-200 after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-gradient-to-r after:from-sky-400 after:to-cyan-400 after:transition after:duration-200 hover:text-white hover:after:scale-x-100";

export async function TopNav() {
  const session = await getSession();
  if (!session) return null;

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/subjects"
          className="group flex shrink-0 flex-col gap-0 leading-none transition hover:opacity-95"
          aria-label="ProLearner — Courses"
        >
          <BrandMark size="md" />
          <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500 transition group-hover:text-sky-400/70 sm:block">
            Dashboard
          </span>
        </Link>
        <nav className="flex items-center gap-5 sm:gap-8">
          <Link href="/subjects" className={navLink}>
            Courses
          </Link>
          <Link href="/profile" className={navLink}>
            Profile
          </Link>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
