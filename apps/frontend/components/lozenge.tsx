import type { ReactNode } from 'react';

export type LozengeAppearance = 'default' | 'success' | 'removed' | 'inprogress' | 'new' | 'moved';

/** A short, uppercase status label. Use `isBold` only when the status needs emphasis. */
export function Lozenge({ appearance = 'default', isBold = false, children }: { appearance?: LozengeAppearance; isBold?: boolean; children: ReactNode }) {
  return <span className={`ui-lozenge ui-lozenge-${appearance}${isBold ? ' ui-lozenge-bold' : ''}`}>{children}</span>;
}
