import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CertificateView } from "@/components/CertificateView";
import { getCertificateGate } from "@/lib/certificate";
import { getSession } from "@/lib/session";

type PageProps = { params: { subjectSlug: string } };

export default async function CertificatePage({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const result = await getCertificateGate(params.subjectSlug, session.userId);

  if (result.ok) {
    return (
      <div className="animate-fade-up space-y-8 pb-12">
        <header className="print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/subjects" className="link-breadcrumb">
              Courses
            </Link>
            <span className="text-slate-600" aria-hidden>
              /
            </span>
            <Link
              href={`/subjects/${params.subjectSlug}`}
              className="link-breadcrumb truncate"
            >
              {result.data.courseTitle}
            </Link>
            <span className="text-slate-600" aria-hidden>
              /
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Certificate
            </span>
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-white sm:text-3xl">
            Your certificate
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Print or save as PDF for your records. The name shown matches your
            profile.
          </p>
        </header>

        <CertificateView
          recipientName={result.data.recipientName}
          courseTitle={result.data.courseTitle}
          issuedAtIso={result.data.issuedAt.toISOString()}
          quizScorePercent={result.data.quizScorePercent}
          quizRemark={result.data.quizRemark}
          quizCorrect={result.data.quizCorrect}
          quizTotal={result.data.quizTotal}
        />
      </div>
    );
  }

  if (result.reason === "not_found") {
    notFound();
  }

  const messages = {
    not_enrolled: {
      title: "Not enrolled",
      body: "You are not enrolled in this course, so a certificate cannot be issued.",
      href: "/subjects",
      cta: "Back to courses",
    },
    incomplete: {
      title: "Course not finished yet",
      body: "Complete every lesson in this course to unlock your certificate.",
      href: `/learn/${params.subjectSlug}`,
      cta: "Continue learning",
    },
    no_name: {
      title: "Add your name",
      body: "Your profile must include your full name before we can generate a certificate.",
      href: "/profile",
      cta: "Go to profile",
    },
    quiz_required: {
      title: "Quiz required",
      body: "Complete every lesson, then pass the course quiz. Your quiz score sets the remark on your certificate.",
      href: `/quiz/${params.subjectSlug}`,
      cta: "Take course quiz",
    },
  } as const;

  const m = messages[result.reason as keyof typeof messages];

  return (
    <div className="animate-fade-up mx-auto max-w-lg space-y-6">
      <div className="glass-panel p-8">
        <h1 className="font-display text-xl font-bold text-white">{m.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">{m.body}</p>
        <Link href={m.href} className="btn-primary mt-6 inline-flex">
          {m.cta}
        </Link>
      </div>
    </div>
  );
}
