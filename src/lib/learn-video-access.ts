import { prisma } from "@/lib/prisma";
import {
  computeUnlockFlags,
  flattenVideos,
  type SectionWithVideos,
} from "@/lib/video-order";

/**
 * If `requestedVideoId` points at an unknown id or a lesson that is still
 * locked by strict order rules, returns a path to redirect the browser to
 * (canonical unlocked lesson or bare learn URL). Returns `null` when the
 * requested id is allowed.
 */
export async function resolveLockedLearnUrlRedirect(
  subjectSlug: string,
  sections: SectionWithVideos[],
  userId: string,
  requestedVideoId: string | null,
): Promise<string | null> {
  const raw = requestedVideoId?.trim();
  if (!raw) return null;

  const orderedIds = flattenVideos(sections).map((v) => v.id);
  if (!orderedIds.includes(raw)) {
    return `/learn/${subjectSlug}`;
  }

  const progressRows = await prisma.videoProgress.findMany({
    where: { userId, videoId: { in: orderedIds } },
    select: { videoId: true, completed: true },
  });
  const completedMap = new Map(
    progressRows.map((p) => [p.videoId, p.completed]),
  );
  const unlocked = computeUnlockFlags(orderedIds, completedMap);
  if (unlocked[raw]) return null;

  const firstUnlocked = orderedIds.find((id) => unlocked[id]);
  return firstUnlocked
    ? `/learn/${subjectSlug}?v=${firstUnlocked}`
    : `/learn/${subjectSlug}`;
}
