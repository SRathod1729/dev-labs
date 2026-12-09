'use client';

import { Circle, CircleCheck, CircleDashed } from 'lucide-react';

export type Status = 'solved' | 'attempted' | 'todo';

export const statusLabel: Record<Status, string> = { solved: 'Solved', attempted: 'Attempted', todo: 'Not started' };

/** Attempted and solved status per lab slug, read on the server by the page. */
export type Progress = Record<string, Exclude<Status, 'todo'>>;

export function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  if (status === 'solved') return <CircleCheck size={size} className="lab-status solved" aria-label="Solved" />;
  if (status === 'attempted') return <CircleDashed size={size} className="lab-status attempted" aria-label="Attempted" />;
  return <Circle size={size} className="lab-status todo" aria-label="Not started" />;
}
