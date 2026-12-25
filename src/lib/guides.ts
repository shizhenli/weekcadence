import { getCollection, type CollectionEntry } from 'astro:content';

export type GuideEntry = CollectionEntry<'guides'>;

/**
 * Returns only guides that are not drafts and whose publish date has arrived.
 * Future-dated posts are rebuilt automatically by the scheduled GitHub Action.
 */
export async function getPublishedGuides(): Promise<GuideEntry[]> {
  const now = new Date();
  const guides = await getCollection('guides', ({ data }) => {
    const isLive = data.draft !== true && data.publishDate.getTime() <= now.getTime();
    return isLive;
  });

  return guides.sort(
    (a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime()
  );
}

export function guidePath(guide: GuideEntry): string {
  return `/guides/${guide.id}/`;
}

export function formatGuideDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
