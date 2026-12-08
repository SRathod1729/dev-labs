import { PrismaClient } from '@prisma/client';
import { getCatalog } from '@dev-labs/shared/content';
import { dockerStatus, removeOrphans } from './src/sandbox.ts';
import { work } from './src/worker.ts';

// The runner is the only Dev Labs process with Docker access. It accepts no network
// requests: it reads jobs from the code_runs table and writes results back.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('Set DATABASE_URL before starting the runner.');
// Load and check every lab now, so broken content stops the runner instead of a run.
const labCount = getCatalog().labs.length;
const concurrency = Math.max(1, Number(process.env.RUNNER_CONCURRENCY ?? 2));

const status = dockerStatus();
if (!status.ok) console.warn(`Runner: Docker is not available (${status.reason}). Start Docker Desktop; runs will fail until it answers.`);

const db = new PrismaClient({ datasourceUrl: databaseUrl });
await db.$connect();
await removeOrphans();

const stop = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => stop.abort());

console.log(`Runner ready (${concurrency} at a time, ${labCount} labs${status.ok ? `, Docker ${status.version}` : ''})`);
await work(db, concurrency, stop.signal);
await db.$disconnect();
