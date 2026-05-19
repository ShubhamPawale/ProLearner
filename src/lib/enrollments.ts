import { prisma } from "@/lib/prisma";

/** Ensures the user has an enrollment row for every subject (idempotent). */
export async function enrollUserInAllSubjects(userId: string) {
  const subjects = await prisma.subject.findMany({ select: { id: true } });
  if (subjects.length === 0) return;

  await prisma.$transaction(
    subjects.map((s) =>
      prisma.enrollment.upsert({
        where: {
          userId_subjectId: { userId, subjectId: s.id },
        },
        create: { userId, subjectId: s.id },
        update: {},
      }),
    ),
  );
}
