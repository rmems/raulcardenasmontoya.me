import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    draft: z.boolean().default(true),
    published: z.coerce.date(),
    eventDate: z.coerce.date().optional(),
    firstDraftBy: z.string().optional(),
    humanRewriteComplete: z.boolean().default(false),
    journal: z.enum(['Field report', 'Diary', 'Informal observation', 'Measured result', 'Proposed experiment']).optional(),
  }),
});
export const collections = { notes };
