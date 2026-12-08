import express, { type ErrorRequestHandler } from 'express';
import { Pool } from 'pg';
import { z } from 'zod';
import { labs } from '../shared/labs.ts';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL before starting Dev Labs.');
const db = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
db.on('error', error => console.error('Idle PostgreSQL connection failed', error));
await db.query(`
  CREATE TABLE IF NOT EXISTS lab_drafts (
    owner UUID NOT NULL, lab TEXT NOT NULL, revision INTEGER NOT NULL, document JSONB NOT NULL,
    PRIMARY KEY (owner, lab)
  )
`);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const payload = z.object({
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

const select = 'SELECT revision, document FROM lab_drafts WHERE owner = $1 AND lab = $2';
const write = `
  INSERT INTO lab_drafts (owner, lab, revision, document)
  SELECT $1::uuid, $2::text, $3::int + 1, $4::jsonb
  WHERE $3::int = 0 OR EXISTS (SELECT 1 FROM lab_drafts WHERE owner = $1 AND lab = $2)
  ON CONFLICT(owner, lab) DO UPDATE SET revision = excluded.revision, document = excluded.document
  WHERE lab_drafts.revision = $3::int
  RETURNING revision
`;

app.get('/api/labs/:slug/draft', async (req, res) => {
  const lab = labs.find(item => item.slug === req.params.slug);
  if (!lab) { res.status(404).json({ error: 'Lab not found.' }); return; }
  const { rows: [row] } = await db.query(select, [res.locals.owner, lab.slug]);
  res.json(row ? { revision: row.revision, draft: row.document } : {
    revision: 0, draft: { scene: { elements: [], files: {} }, snippets: lab.starter, review: lab.review.map(() => false) },
  });
});

app.put('/api/labs/:slug/draft', async (req, res) => {
  const lab = labs.find(item => item.slug === req.params.slug);
  if (!lab) { res.status(404).json({ error: 'Lab not found.' }); return; }
  const parsed = payload.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'This draft contains unsupported data or exceeds the size limit.' }); return; }
  const { draft, revision } = parsed.data;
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
