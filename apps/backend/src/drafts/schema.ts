import { languageIds } from '@dev-labs/shared/labs';
import { z } from 'zod';

export const draftPayload = z.object({
  scope: z.string().length(64),
  revision: z.number().int().min(0).max(2147483646),
  draft: z.object({
    scene: z.object({
      elements: z.array(z.object({ id: z.string(), type: z.string() }).passthrough()).max(3000),
      files: z.record(z.string(), z.object({ id: z.string(), dataURL: z.string().startsWith('data:image/'), mimeType: z.string(), created: z.number() }).passthrough()),
    }),
    snippets: z.record(z.string(), z.string().max(100000)),
    review: z.array(z.boolean()),
    language: z.enum(languageIds).optional(),
  }),
});


export type DraftDocument = z.infer<typeof draftPayload>['draft'];
