import type { PrismaClient } from '@prisma/client';
import { Router } from 'express';
import type { SessionLocals } from '../middleware/session.ts';

export type LabStatus = 'attempted' | 'solved';

/** Per-lab progress for the catalog: a saved draft means attempted, an accepted submit means solved. */
export function createProgressRouter(db: PrismaClient) {
  const router = Router();

  router.get<{}, unknown, unknown, unknown, SessionLocals>('/progress', async (_req, res) => {
    const { owner } = res.locals;
    const [drafts, solved] = await Promise.all([
      db.labDraft.findMany({ where: { owner }, select: { lab: true } }),
      db.codeRun.findMany({ where: { owner, mode: 'submit', verdict: 'ok' }, distinct: ['lab'], select: { lab: true } }),
    ]);
    const labs: Record<string, LabStatus> = {};
    for (const { lab } of drafts) labs[lab] = 'attempted';
    for (const { lab } of solved) labs[lab] = 'solved';
    res.json({ labs });
  });

  return router;
}
