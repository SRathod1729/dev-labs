'use client';

import { Circle, CircleCheck, CircleDashed } from 'lucide-react';
import { useEffect, useState } from 'react';

export type Status = 'solved' | 'attempted' | 'todo';

export const statusLabel: Record<Status, string> = { solved: 'Solved', attempted: 'Attempted', todo: 'Not started' };

/**
 * Progress per lab slug from /api/progress: a saved draft is attempted, an accepted submit
 * is solved. Null while loading or when it cannot be read. Pass Clerk's getToken when signed in.
 */
export function useProgress(getToken?: () => Promise<string | null>) {
  const [progress, setProgress] = useState<Record<string, Exclude<Status, 'todo'>> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const token = getToken ? await getToken() : null;
      const response = await fetch('/api/progress', {
        cache: 'no-store', signal: controller.signal,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (response.ok) setProgress((await response.json()).labs);
    })().catch(() => {});
    return () => controller.abort();
  }, [getToken]);
  return progress;
}

export function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  if (status === 'solved') return <CircleCheck size={size} className="lab-status solved" aria-label="Solved" />;
  if (status === 'attempted') return <CircleDashed size={size} className="lab-status attempted" aria-label="Attempted" />;
  return <Circle size={size} className="lab-status todo" aria-label="Not started" />;
}
