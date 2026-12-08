import express, { type ErrorRequestHandler } from 'express';
import { createHash } from 'node:crypto';
import { clerkMiddleware, getAuth } from '@clerk/express';
import { Pool } from 'pg';
import { z } from 'zod';
import { labs } from '../shared/labs.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL before starting Dev Labs.');
const db = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
db.on('error', error => console.error('Idle PostgreSQL connection failed', error));
await db.query(`
  CREATE TABLE IF NOT EXISTS lab_drafts (
    owner TEXT NOT NULL, lab TEXT NOT NULL, revision INTEGER NOT NULL, document JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (owner, lab)
  );
  DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'lab_drafts'
        AND column_name = 'owner' AND data_type = 'uuid') THEN
      ALTER TABLE lab_drafts ALTER COLUMN owner TYPE TEXT USING owner::text;
    END IF;
  END $$;
  ALTER TABLE lab_drafts ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
`);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const secretKey = process.env.CLERK_SECRET_KEY;
const allowedOrigins = (process.env.CLERK_AUTHORIZED_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',').map(value => value.trim()).filter(Boolean);
const clerkEnabled = Boolean(publishableKey && secretKey);
if (clerkEnabled) {
  app.use('/api', clerkMiddleware({ publishableKey, secretKey, authorizedParties: allowedOrigins }));
}

const payload = z.object({
  scope: z.string().length(64),
  revision: z.number().int().min(0).max(2147483646),
  draft: z.object({
    scene: z.object({
      elements: z.array(z.object({ id: z.string(), type: z.string() }).passthrough()).max(3000),
      files: z.record(z.string(), z.object({ id: z.string(), dataURL: z.string().startsWith('data:image/'), mimeType: z.string(), created: z.number() }).passthrough()),
    }),
    snippets: z.record(z.string(), z.string().max(100000)),
    review: z.array(z.boolean()),
  }),
});

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.get('sec-fetch-site') === 'cross-site') {
    res.status(403).json({ error: 'Cross-site requests are disabled.' });
    return;
  }
  if (clerkEnabled) {
    const { userId } = getAuth(req);
    if (userId) {
      res.locals.owner = 'account:' + userId;
      res.locals.signedIn = true;
      next();
      return;
    }
    if (req.get('authorization') || /(?:^|;\s*)__session(?:_[^=;]+)?=/.test(req.headers.cookie ?? '')) {
      res.status(401).json({ error: 'Your account session expired. Sign in again.' });
      return;
    }
  }
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)design_lab=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:;|$)/)?.[1];
  res.locals.owner = cookie ?? crypto.randomUUID();
  if (!cookie && req.method === 'GET') res.cookie('design_lab', res.locals.owner, {
    httpOnly: true, sameSite: 'lax', secure: req.get('x-forwarded-proto') === 'https',
    maxAge: 180 * 86400000, path: '/',
  });
  if (!cookie && req.method !== 'GET') {
    res.status(401).json({ error: 'Reload the lab to start a browser session.' });
    return;
  }
  next();
});

app.get('/api/my-labs', async (_req, res) => {
  if (!res.locals.signedIn) { res.status(401).json({ error: 'Sign in to see your labs.' }); return; }
  const { rows } = await db.query(
    'SELECT lab, updated_at FROM lab_drafts WHERE owner = $1 ORDER BY updated_at DESC',
    [res.locals.owner],
  );
  res.json(rows);
});

function draftScope(owner: string) {
  return createHash('sha256').update(owner).digest('hex');
}

const select = 'SELECT revision, document FROM lab_drafts WHERE owner = $1 AND lab = $2';
const write = `
  INSERT INTO lab_drafts (owner, lab, revision, document)
  SELECT $1::text, $2::text, $3::int + 1, $4::jsonb
  WHERE $3::int = 0 OR EXISTS (SELECT 1 FROM lab_drafts WHERE owner = $1 AND lab = $2)
  ON CONFLICT(owner, lab) DO UPDATE SET revision = excluded.revision, document = excluded.document, updated_at = now()
  WHERE lab_drafts.revision = $3::int
  RETURNING revision
`;

app.get('/api/labs/:slug/draft', async (req, res) => {
  const lab = labs.find(item => item.slug === req.params.slug);
  if (!lab) { res.status(404).json({ error: 'Lab not found.' }); return; }
  const { rows: [row] } = await db.query(select, [res.locals.owner, lab.slug]);
  const scope = draftScope(res.locals.owner);
  res.json(row ? { revision: row.revision, draft: row.document, scope } : {
    revision: 0, scope, draft: { scene: { elements: [], files: {} }, snippets: lab.starter, review: lab.review.map(() => false) },
  });
});

app.put('/api/labs/:slug/draft', async (req, res) => {
  const lab = labs.find(item => item.slug === req.params.slug);
  if (!lab) { res.status(404).json({ error: 'Lab not found.' }); return; }
  const parsed = payload.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'This draft contains unsupported data or exceeds the size limit.' }); return; }
  const { draft, revision, scope } = parsed.data;
  if (scope !== draftScope(res.locals.owner)) {
    res.status(409).json({ error: 'Your session changed. Export your work before reloading the lab.' });
    return;
  }
  const files = Object.keys(draft.snippets);
  if (draft.review.length !== lab.review.length || files.length !== Object.keys(lab.starter).length ||
      !files.every(file => Object.hasOwn(lab.starter, file))) {
    res.status(400).json({ error: 'This draft does not match the exercise.' }); return;
  }
  const owner = res.locals.owner;
  const result = await db.query(write, [owner, lab.slug, revision, JSON.stringify(draft)]);
  if (!result.rowCount) { res.status(409).json({ error: 'This draft changed in another tab. Export your changes before reloading.' }); return; }
  res.json({ revision: revision + 1 });
});

const errors: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.status === 400 || error.status === 413) {
    res.status(error.status).json({ error: 'This draft could not be read or is too large.' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Draft storage is unavailable. Try again.' });
};
app.use(errors);
app.listen(Number(process.env.LAB_API_PORT ?? 4101), '127.0.0.1', () => console.log('Lab API ready'));
