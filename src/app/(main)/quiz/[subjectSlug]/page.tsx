import { notFound, redirect } from "next/navigation";
import { QuizCourseClient } from "@/components/QuizCourseClient";
import { prisma } from "@/lib/prisma";
import { getSubjectCurriculumForPage } from "@/lib/subject-payload";
import { getSession } from "@/lib/session";

type PageProps = { params: { subjectSlug: string } };

export default async function QuizPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const payload = await getSubjectCurriculumForPage(
    params.subjectSlug,
    session.userId,
  );
  if (!payload) notFound();

  const subject = await prisma.subject.findUnique({
    where: { slug: params.subjectSlug },
    include: {
      quizQuestions: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          question: true,
          options: true,
          order: true,
        },
      },
    },
  });
  if (!subject) notFound();

  const lessonsComplete =
    payload.progress.totalLessons > 0 &&
    payload.progress.completedLessons === payload.progress.totalLessons;

  const questions = subject.quizQuestions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options as string[],
    order: q.order,
  }));

  return (
    <QuizCourseClient
      subjectTitle={payload.subject.title}
      subjectSlug={params.subjectSlug}
      questions={questions}
      existingAttempt={payload.quiz.attempt}
      lessonsComplete={lessonsComplete}
    />
  );
}
