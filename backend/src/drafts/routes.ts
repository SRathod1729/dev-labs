import { createHash } from 'node:crypto';
import { Router } from 'express';
import { labs } from '../../../shared/labs.ts';
import type { SessionLocals } from '../middleware/session.ts';
import type { DraftRepository } from './repository.ts';
import { draftPayload } from './schema.ts';

function draftScope(owner: string) {
  return createHash('sha256').update(owner).digest('hex');
}

export function createDraftRouter(drafts: DraftRepository) {
  const router = Router();

  router.get<{}, unknown, unknown, unknown, SessionLocals>('/my-labs', async (_req, res) => {
    if (!res.locals.signedIn) {
      res.status(401).json({ error: 'Sign in to see your labs.' });
      return;
    }

    res.json(await drafts.list(res.locals.owner));
  });

  router.get<{ slug: string }, unknown, unknown, unknown, SessionLocals>('/labs/:slug/draft', async (req, res) => {
    const lab = labs.find(item => item.slug === req.params.slug);
    if (!lab) {
      res.status(404).json({ error: 'Lab not found.' });
      return;
    }

    const row = await drafts.find(res.locals.owner, lab.slug);
    const scope = draftScope(res.locals.owner);
    res.json(row ? { revision: row.revision, draft: row.document, scope } : {
      revision: 0,
      scope,
      draft: {
        scene: { elements: [], files: {} },
        snippets: lab.starter,
        review: lab.review.map(() => false),
      },
    });
  });

  router.put<{ slug: string }, unknown, unknown, unknown, SessionLocals>('/labs/:slug/draft', async (req, res) => {
    const lab = labs.find(item => item.slug === req.params.slug);
    if (!lab) {
      res.status(404).json({ error: 'Lab not found.' });
      return;
    }

    const parsed = draftPayload.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'This draft contains unsupported data or exceeds the size limit.' });
      return;
    }

    const { draft, revision, scope } = parsed.data;
    const { owner } = res.locals;
    if (scope !== draftScope(owner)) {
      res.status(409).json({ error: 'Your session changed. Export your work before reloading the lab.' });
      return;
    }

    const files = Object.keys(draft.snippets);
    if (
      draft.review.length !== lab.review.length ||
      files.length !== Object.keys(lab.starter).length ||
      !files.every(file => Object.hasOwn(lab.starter, file))
    ) {
      res.status(400).json({ error: 'This draft does not match the exercise.' });
      return;
    }

    const savedRevision = await drafts.save(owner, lab.slug, revision, draft);
    if (savedRevision === undefined) {
      res.status(409).json({ error: 'This draft changed in another tab. Export your changes before reloading.' });
      return;
    }

    res.json({ revision: savedRevision });
  });

  return router;
}
