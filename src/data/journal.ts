import { getCollection } from 'astro:content';

// Opt in locally with JOURNAL_PREVIEW=1 npm run dev. Production uses published entries only.
export const previewJournal = import.meta.env.DEV && process.env.JOURNAL_PREVIEW === '1';

export async function journalDrafts() {
  if (!previewJournal) return [];
  return getCollection('notes', ({ data }) => data.draft && Boolean(data.journal));
}
