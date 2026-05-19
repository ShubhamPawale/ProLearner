import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type Params = { params: { slug: string } };

export async function GET(_req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const subject = await prisma.subject.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      title: true,
      slug: true,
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

  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  const attempt = await prisma.quizAttempt.findUnique({
    where: {
      userId_subjectId: {
        userId: session.userId,
        subjectId: subject.id,
      },
    },
    select: {
      scorePercent: true,
      remark: true,
      correctCount: true,
      totalCount: true,
      submittedAt: true,
    },
  });

  const questions = subject.quizQuestions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options as string[],
    order: q.order,
  }));

  return NextResponse.json({
    subject: { title: subject.title, slug: subject.slug },
    questions,
    questionCount: questions.length,
    attempt,
  });
}
