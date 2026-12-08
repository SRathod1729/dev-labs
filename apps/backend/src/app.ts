import { clerkMiddleware } from '@clerk/express';
import type { PrismaClient } from '@prisma/client';
import express from 'express';
import type { config } from './config.ts';
import type { DraftRepository } from './drafts/repository.ts';
import { createDraftRouter } from './drafts/routes.ts';
import { handleError } from './middleware/errors.ts';
import { createSessionMiddleware } from './middleware/session.ts';
import { createProgressRouter } from './progress/routes.ts';
import type { RunRepository } from './runs/repository.ts';
import { createRunRouter } from './runs/routes.ts';

export function createApp(db: PrismaClient, drafts: DraftRepository, runs: RunRepository, clerk: typeof config.clerk) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  if (clerk) {
    app.use('/api', clerkMiddleware(clerk));
  }

  app.use('/api', createSessionMiddleware(Boolean(clerk)), createDraftRouter(drafts), createRunRouter(runs), createProgressRouter(db));
  app.use(handleError);
  return app;
}
