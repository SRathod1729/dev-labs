import type { Prisma, PrismaClient } from '@prisma/client';
import type { DraftDocument } from './schema.ts';

export function createDraftRepository(db: PrismaClient) {
  return {
    async list(owner: string) {
      const rows = await db.labDraft.findMany({
        where: { owner },
        orderBy: { updatedAt: 'desc' },
        select: { lab: true, updatedAt: true },
      });
      return rows.map(({ lab, updatedAt }) => ({ lab, updated_at: updatedAt }));
    },

    find(owner: string, lab: string) {
      return db.labDraft.findUnique({
        where: { owner_lab: { owner, lab } },
        select: { revision: true, document: true },
      });
    },

    async save(owner: string, lab: string, revision: number, draft: DraftDocument) {
      const nextRevision = revision + 1;
      const document = draft as Prisma.InputJsonObject;
      const data = { revision: nextRevision, document };

      if (revision === 0) {
        const { count } = await db.labDraft.createMany({
          data: { owner, lab, ...data },
          skipDuplicates: true,
        });
        if (count) return nextRevision;
      }

      const { count } = await db.labDraft.updateMany({
        where: { owner, lab, revision },
        data,
      });
      return count ? nextRevision : undefined;
    },
  };
}

export type DraftRepository = ReturnType<typeof createDraftRepository>;
