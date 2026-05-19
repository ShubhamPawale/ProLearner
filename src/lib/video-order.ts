import type { Section, Video } from "@prisma/client";

export type SectionWithVideos = Section & { videos: Video[] };

export function flattenVideos(sections: SectionWithVideos[]) {
  const sortedSections = [...sections].sort((a, b) => a.order - b.order);
  const out: Array<
    Video & { sectionTitle: string; sectionOrder: number }
  > = [];
  for (const s of sortedSections) {
    const vids = [...s.videos].sort((a, b) => a.order - b.order);
    for (const v of vids) {
      out.push({
        ...v,
        sectionTitle: s.title,
        sectionOrder: s.order,
      });
    }
  }
  return out;
}

/**
 * Strict linear order: the first lesson is always available; each later lesson
 * unlocks only when the **immediately previous** lesson in curriculum order is
 * marked completed (section `order`, then video `order`).
 */
export function computeUnlockFlags(
  orderedVideoIds: string[],
  completedByVideoId: Map<string, boolean>,
) {
  const unlocked: Record<string, boolean> = {};
  orderedVideoIds.forEach((id, index) => {
    if (index === 0) {
      unlocked[id] = true;
      return;
    }
    const prevId = orderedVideoIds[index - 1];
    unlocked[id] = completedByVideoId.get(prevId) === true;
  });
  return unlocked;
}
