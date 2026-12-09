import type { Prisma, PrismaClient } from '@prisma/client';
import { getCatalog, getHiddenTests } from '@dev-labs/shared/content';
import { entryFile, fileName, labLanguages, starterFiles, type LanguageId } from '@dev-labs/shared/labs';
import { runInSandbox, type RunResult } from './sandbox.ts';
import { runService, type ServiceRunResult } from './service.ts';

type ClaimedRun = { id: string; owner: string; lab: string; language: string; mode: string; files: Record<string, string>; stdin: string };

/** Take the oldest queued run. SKIP LOCKED lets several runners share the table safely. */
async function claim(db: PrismaClient) {
  const rows = await db.$queryRaw<ClaimedRun[]>`
    UPDATE code_runs SET status = 'running', started_at = now()
    WHERE id = (
      SELECT id FROM code_runs WHERE status = 'queued'
      ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1
    )
    RETURNING id, owner, lab, language, mode, files, stdin`;
  return rows[0];
}

function finish(db: PrismaClient, id: string, result: RunResult | ServiceRunResult) {
  const { report, ...rest } = 'report' in result ? result : { ...result, report: null };
  return db.codeRun.update({
    where: { id },
    data: { status: 'finished', finishedAt: new Date(), ...rest, report: (report ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}

/** Map draft keys (`python/solution.py`) to file names and pick the entry file. */
function prepare(run: ClaimedRun) {
  if (!run.owner.startsWith('account:')) return null;
  const lab = getCatalog().findLab(run.lab);
  const language = run.language as LanguageId;
  if (!lab || !labLanguages(lab).includes(language)) return null;
  const starter = Object.keys(starterFiles(lab, language));
  const files = Object.fromEntries(Object.entries(run.files)
    .filter(([key]) => starter.includes(key))
    .map(([key, source]) => [fileName(key), source]));
  return { lab, language, files, entry: fileName(entryFile(lab, language)) };
}

async function execute(db: PrismaClient, run: ClaimedRun) {
  const prepared = prepare(run);
  let result: RunResult | ServiceRunResult;
  if (!prepared) {
    result = { verdict: 'system_error', stdout: '', stderr: 'This run is no longer eligible for execution.', exitCode: null, durationMs: null, truncated: false };
  } else if (prepared.lab.service) {
    // Service labs: Run sends the sample requests; Submit adds hidden tests and the load test.
    const submit = run.mode === 'submit';
    const hidden = submit ? getHiddenTests(prepared.lab.slug) : [];
    result = submit && !hidden.length ? {
      verdict: 'system_error', stdout: '', stderr: 'Private grading is unavailable for this lab. Use Run for the public samples.',
      exitCode: null, durationMs: null, truncated: false, report: null,
    } : await runService({
      id: run.id, language: prepared.language, files: prepared.files, entry: prepared.entry, spec: prepared.lab.service,
      hidden, load: submit,
    });
  } else {
    result = await runInSandbox({ id: run.id, stdin: run.stdin, language: prepared.language, files: prepared.files, entry: prepared.entry });
  }
  await finish(db, run.id, result);
  console.log(`run ${run.id} ${run.language} ${run.mode} ${result.verdict} ${result.durationMs ?? '-'}ms`);
}

/** Close out runs stranded by a crash, and queued runs nobody picked up in time. */
export async function expireStale(db: PrismaClient) {
  const error = { status: 'finished', verdict: 'system_error', finishedAt: new Date(), stdout: '', truncated: false };
  await db.codeRun.updateMany({
    where: { status: 'running', startedAt: { lt: new Date(Date.now() - 4 * 60_000) } },
    data: { ...error, stderr: 'The runner stopped during this run. Run it again.' },
  });
  await db.codeRun.updateMany({
    where: { status: 'queued', createdAt: { lt: new Date(Date.now() - 2 * 60_000) } },
    data: { ...error, stderr: 'The runner was busy or offline. Run it again.' },
  });
}

/** Run up to `concurrency` jobs at a time until `signal` aborts. */
export async function work(db: PrismaClient, concurrency: number, signal: AbortSignal) {
  const active = new Set<Promise<void>>();
  let lastSweep = 0;
  while (!signal.aborted) {
    if (Date.now() - lastSweep > 30_000) {
      lastSweep = Date.now();
      await expireStale(db).catch(error => console.error('Could not expire stale runs', error));
    }
    if (active.size >= concurrency) {
      await Promise.race(active);
      continue;
    }
    const run = await claim(db).catch(error => { console.error('Could not read the run queue', error); return undefined; });
    if (!run) {
      await new Promise(resolve => setTimeout(resolve, 300));
      continue;
    }
    const job = execute(db, run)
      .catch(async error => {
        console.error(`run ${run.id} failed`, error);
        await finish(db, run.id, { verdict: 'system_error', stdout: '', stderr: 'The runner hit an error. Run it again.', exitCode: null, durationMs: null, truncated: false }).catch(() => {});
      })
      .finally(() => active.delete(job));
    active.add(job);
  }
  await Promise.allSettled(active);
}
