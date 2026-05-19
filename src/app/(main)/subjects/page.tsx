import { redirect } from "next/navigation";
import { DatabaseUnavailable } from "@/components/DatabaseUnavailable";
import { SubjectsExploreClient } from "@/components/SubjectsExploreClient";
import { enrollUserInAllSubjects } from "@/lib/enrollments";
import { isDbConnectionError } from "@/lib/is-db-connection-error";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function SubjectsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  let subjects;
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true },
    });
    if (!user) {
      redirect("/api/auth/clear-session");
    }

    await enrollUserInAllSubjects(user.id);

    subjects = await prisma.subject.findMany({
    where: {
      enrollments: { some: { userId: session.userId } },
    },
    orderBy: { order: "asc" },
    include: {
      _count: { select: { sections: true } },
      sections: {
        select: {
          _count: { select: { videos: true } },
        },
      },
    },
  });
  } catch (e) {
    if (isDbConnectionError(e)) {
      const detail = e instanceof Error ? e.message : undefined;
      return <DatabaseUnavailable detail={detail} />;
    }
    throw e;
  }

  const payload = subjects.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    description: s.description,
    sectionCount: s._count.sections,
    lessonCount: s.sections.reduce(
      (acc, sec) => acc + sec._count.videos,
      0,
    ),
  }));

  return <SubjectsExploreClient subjects={payload} />;
}
