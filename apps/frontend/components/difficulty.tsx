const levels = { Easy: 1, Medium: 2, Hard: 3 } as const;

/** Difficulty as three dots filled up to the level, with the level name beside them. Colored by level. */
export function Difficulty({ level, showLabel = true }: { level: keyof typeof levels; showLabel?: boolean }) {
  const filled = levels[level];
  return <span className="ui-difficulty" data-level={level.toLowerCase()} aria-label={showLabel ? undefined : level}>
    {[1, 2, 3].map(dot => <i key={dot} className={dot <= filled ? 'on' : undefined} aria-hidden />)}
    {showLabel && <span>{level}</span>}
  </span>;
}
