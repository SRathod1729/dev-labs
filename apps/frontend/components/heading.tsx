import type { ReactNode } from 'react';

export type HeadingSize = 'xxlarge' | 'xlarge' | 'large' | 'medium' | 'small' | 'xsmall' | 'xxsmall';
type Level = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
const defaultLevel: Record<HeadingSize, Level> = {
  xxlarge: 'h1', xlarge: 'h1', large: 'h2', medium: 'h3', small: 'h4', xsmall: 'h5', xxsmall: 'h6',
};

/** Heading on the Atlassian type scale. `size` sets the look; `as` sets the document level. */
export function Heading({ size, as, id, children }: { size: HeadingSize; as?: Level; id?: string; children: ReactNode }) {
  const Tag = as ?? defaultLevel[size];
  return <Tag id={id} className={`ui-heading ui-heading-${size}`}>{children}</Tag>;
}
