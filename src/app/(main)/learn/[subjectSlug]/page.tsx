import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { LearnCourseClient } from "@/components/LearnCourseClient";
import { resolveLockedLearnUrlRedirect } from "@/lib/learn-video-access";
import { getSession } from "@/lib/session";
import type { SectionWithVideos } from "@/lib/video-order";

type PageProps = {
  params: { subjectSlug: string };
  searchParams: Record<string, string | string[] | undefined>;
};

function pickVideoQuery(
  raw: string | string[] | undefined,
): string | null {
  if (raw === undefined) return null;
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (typeof s !== "string") return null;
  const t = s.trim();
  return t.length ? t : null;
}

function LearnFallback() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-zinc-800" />
      <div className="aspect-video w-full animate-pulse rounded-lg bg-zinc-800" />
    </div>
  );
}

export default async function LearnPage({ params, searchParams }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect(`/login?from=/learn/${params.subjectSlug}`);
  }

  const subject = await prisma.subject.findUnique({
    where: { slug: params.subjectSlug },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { videos: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!subject) notFound();

  await prisma.enrollment.upsert({
    where: {
      userId_subjectId: {
        userId: session.userId,
        subjectId: subject.id,
      },
    },
    create: { userId: session.userId, subjectId: subject.id },
    update: {},
  });

  const vParam = pickVideoQuery(searchParams.v);
  const sections = subject.sections as SectionWithVideos[];
  const redirectTo = await resolveLockedLearnUrlRedirect(
    subject.slug,
    sections,
    session.userId,
    vParam,
  );
  if (redirectTo) {
    redirect(redirectTo);
  }

  return (
    <Suspense fallback={<LearnFallback />}>
      <LearnCourseClient subjectSlug={subject.slug} />
    </Suspense>
  );
}
