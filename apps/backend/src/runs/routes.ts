import { Router } from 'express';
import { getCatalog } from '@dev-labs/shared/content';
import { labLanguages, languageIds, starterFiles } from '@dev-labs/shared/labs';
import { z } from 'zod';
import type { SessionLocals } from '../middleware/session.ts';
import type { RunRepository } from './repository.ts';

const maxSourceBytes = 200 * 1024;

const runPayload = z.object({
  language: z.enum(languageIds),
  files: z.record(z.string(), z.string().max(100_000)),
  stdin: z.string().max(64 * 1024).default(''),
  /** Service labs only: Run sends sample requests, Submit adds hidden tests and the load test. */
  mode: z.enum(['run', 'submit']).default('run'),
});

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createRunRouter(runs: RunRepository) {
  const router = Router();

  router.use(['/labs/:slug/runs', '/runs/:id'], (_req, res, next) => {
    if (!res.locals.signedIn) {
      res.status(401).json({ error: 'Sign in to run code.' });
      return;
    }
    next();
  });

  router.post<{ slug: string }, unknown, unknown, unknown, SessionLocals>('/labs/:slug/runs', async (req, res) => {
    const lab = getCatalog().findLab(req.params.slug);
    if (!lab) {
      res.status(404).json({ error: 'Lab not found.' });
      return;
    }

    const parsed = runPayload.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'This run has unsupported data or is too large.' });
      return;
    }

    // Only the language's own starter files may be sent, and all of them must be present.
    // This allowlist is what keeps file names like "../../etc/passwd" out of the runner.
    const { language, files, stdin, mode } = parsed.data;
    if (!labLanguages(lab).includes(language)) {
      res.status(400).json({ error: 'This lab cannot be written in that language.' });
      return;
    }
    const expected = Object.keys(starterFiles(lab, language));
    const sent = Object.keys(files);
    const size = sent.reduce((total, name) => total + Buffer.byteLength(files[name], 'utf8'), 0);
    if (sent.length !== expected.length || !expected.every(name => Object.hasOwn(files, name)) || size > maxSourceBytes) {
      res.status(400).json({ error: 'This run does not match the lab files or is too large.' });
      return;
    }

    const queued = lab.service
      ? await runs.queue(res.locals.owner, { lab: lab.slug, language, files, stdin: '', mode })
      : await runs.queue(res.locals.owner, { lab: lab.slug, language, files, stdin, mode: 'program' });
    if ('limited' in queued) {
      res.status(429).json({ error: queued.limited === 'active'
        ? 'A run is already in progress. Wait for it to finish.'
        : 'You have reached 10 runs a minute. Try again shortly.' });
      return;
    }
    res.status(202).json(queued);
  });

  router.get<{ id: string }, unknown, unknown, unknown, SessionLocals>('/runs/:id', async (req, res) => {
    const run = uuid.test(req.params.id) ? await runs.find(res.locals.owner, req.params.id) : null;
    if (!run) {
      res.status(404).json({ error: 'Run not found.' });
      return;
    }
    res.json(run);
  });

  return router;
}
