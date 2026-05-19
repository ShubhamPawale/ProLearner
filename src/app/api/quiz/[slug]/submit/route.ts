import { NextResponse } from "next/server";
import { z } from "zod";
import { areAllLessonsCompleteForSubject } from "@/lib/lessons-complete";
import { remarkFromScorePercent } from "@/lib/quiz-remark";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const schema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().min(1),
      selectedIndex: z.number().int().min(0).max(3),
    }),
  ),
});

type Params = { params: { slug: string } };

export async function POST(req: Request, { params }: Params) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const subject = await prisma.subject.findUnique({
    where: { slug: params.slug },
    include: {
      quizQuestions: { orderBy: { order: "asc" } },
    },
  });

  if (!subject) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  const questions = subject.quizQuestions;
  if (questions.length < 15) {
    return NextResponse.json(
      { error: "Quiz is not configured for this course yet." },
      { status: 503 },
    );
  }

  const lessonsComplete = await areAllLessonsCompleteForSubject(
    session.userId,
    subject.id,
  );
  if (!lessonsComplete) {
    return NextResponse.json(
      { error: "Complete every lesson before submitting the quiz." },
      { status: 403 },
    );
  }

  const answerMap = new Map(
    parsed.data.answers.map((a) => [a.questionId, a.selectedIndex]),
  );

  let correctCount = 0;
  for (const q of questions) {
    const selected = answerMap.get(q.id);
    if (selected === undefined) {
      return NextResponse.json(
        { error: "Answer every question before submitting." },
        { status: 400 },
      );
    }
    if (selected === q.correctIndex) correctCount += 1;
  }

  const totalCount = questions.length;
  const scorePercent = Math.round((correctCount / totalCount) * 100);
  const remark = remarkFromScorePercent(scorePercent);

  const attempt = await prisma.quizAttempt.upsert({
    where: {
      userId_subjectId: {
        userId: session.userId,
        subjectId: subject.id,
      },
    },
    create: {
      userId: session.userId,
      subjectId: subject.id,
      correctCount,
      totalCount,
      scorePercent,
      remark,
    },
    update: {
      correctCount,
      totalCount,
      scorePercent,
      remark,
      submittedAt: new Date(),
    },
  });

  return NextResponse.json({
    ok: true,
    correctCount: attempt.correctCount,
    totalCount: attempt.totalCount,
    scorePercent: attempt.scorePercent,
    remark: attempt.remark,
  });
}
