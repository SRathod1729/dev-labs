import type { Prisma, PrismaClient } from '@prisma/client';

export const runLimits = { perMinute: 10, active: 1 };

export type QueueResult = { id: string } | { limited: 'active' | 'rate' };

export function createRunRepository(db: PrismaClient) {
  return {
    /**
     * Queue a run unless the owner already has one in progress or used up this minute's runs.
     * The advisory lock makes the check and insert atomic per owner, so parallel requests
     * cannot slip past the limits.
     */
    queue(owner: string, run: { lab: string; language: string; files: Record<string, string>; stdin: string; mode: 'program' | 'run' | 'submit' }): Promise<QueueResult> {
      return db.$transaction(async tx => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${owner}))`;
        const active = await tx.codeRun.count({ where: { owner, status: { in: ['queued', 'running'] } } });
        if (active >= runLimits.active) return { limited: 'active' as const };
        const recent = await tx.codeRun.count({ where: { owner, createdAt: { gt: new Date(Date.now() - 60_000) } } });
        if (recent >= runLimits.perMinute) return { limited: 'rate' as const };
        const { id } = await tx.codeRun.create({
          data: { owner, ...run, files: run.files as Prisma.InputJsonObject },
          select: { id: true },
        });
        return { id };
      });
    },

    /** A run's result, only for its owner. */
    find(owner: string, id: string) {
      return db.codeRun.findFirst({
        where: { id, owner },
        select: { id: true, mode: true, status: true, verdict: true, stdout: true, stderr: true, exitCode: true, durationMs: true, truncated: true, report: true },
      });
    },
  };
}

export type RunRepository = ReturnType<typeof createRunRepository>;
