import { prisma } from "@/lib/prisma";
import {
  flattenVideos,
  type SectionWithVideos,
} from "@/lib/video-order";

/** True when the user has marked every lesson in the course as completed. */
export async function areAllLessonsCompleteForSubject(
  userId: string,
  subjectId: string,
): Promise<boolean> {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { videos: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!subject) return false;

  const flat = flattenVideos(subject.sections as SectionWithVideos[]);
  const videoIds = flat.map((v) => v.id);
  if (videoIds.length === 0) return false;

  const completed = await prisma.videoProgress.count({
    where: {
      userId,
      videoId: { in: videoIds },
      completed: true,
    },
  });
  return completed === videoIds.length;
}
