import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import {
  computeUnlockFlags,
  flattenVideos,
  type SectionWithVideos,
} from "@/lib/video-order";

const schema = z.object({
  videoId: z.string().min(1),
  completed: z.boolean().optional(),
  last_position_seconds: z.number().nonnegative().finite().optional(),
});

export async function PATCH(req: Request) {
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

  const { videoId, completed, last_position_seconds: lastPositionSecondsRaw } =
    parsed.data;
  const lastPositionSecondsIn =
    lastPositionSecondsRaw !== undefined
      ? Math.floor(lastPositionSecondsRaw)
      : undefined;

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: {
      section: {
        include: {
          subject: {
            include: {
              sections: {
                orderBy: { order: "asc" },
                include: { videos: { orderBy: { order: "asc" } } },
              },
            },
          },
        },
      },
    },
  });

  if (!video) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  const subjectId = video.section.subject.id;
  await prisma.enrollment.upsert({
    where: {
      userId_subjectId: {
        userId: session.userId,
        subjectId,
      },
    },
    create: { userId: session.userId, subjectId },
    update: {},
  });

  const sections = video.section.subject
    .sections as SectionWithVideos[];
  const flat = flattenVideos(sections);
  const orderedIds = flat.map((v) => v.id);
  const idx = orderedIds.indexOf(videoId);
  if (idx === -1) {
    return NextResponse.json({ error: "Invalid video" }, { status: 400 });
  }

  const progressRows = await prisma.videoProgress.findMany({
    where: { userId: session.userId, videoId: { in: orderedIds } },
  });
  const completedMap = new Map(
    progressRows.map((p) => [p.videoId, p.completed]),
  );

  const unlocked = computeUnlockFlags(orderedIds, completedMap);
  if (!unlocked[videoId]) {
    return NextResponse.json(
      {
        error: "Complete the previous lesson before accessing this one.",
        code: "ORDER_LOCKED",
      },
      { status: 403 },
    );
  }

  const existing = progressRows.find((p) => p.videoId === videoId);
  let lastPositionSeconds = lastPositionSecondsIn;
  if (lastPositionSecondsIn !== undefined) {
    const prev = existing?.lastPositionSeconds ?? 0;
    lastPositionSeconds = Math.max(prev, lastPositionSecondsIn);
  }

  await prisma.videoProgress.upsert({
    where: {
      userId_videoId: { userId: session.userId, videoId },
    },
    create: {
      userId: session.userId,
      videoId,
      completed: completed ?? false,
      lastPositionSeconds: lastPositionSeconds ?? 0,
    },
    update: {
      ...(completed !== undefined ? { completed } : {}),
      ...(lastPositionSeconds !== undefined
        ? { lastPositionSeconds }
        : {}),
    },
  });

  return NextResponse.json({ ok: true });
}
