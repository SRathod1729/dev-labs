import type { Lab } from '@dev-labs/shared/labs';

/** The few lab fields the saved-labs lists show; server pages pass these to the client. */
export type LabSummary = Pick<Lab, 'slug' | 'title' | 'track' | 'topics' | 'difficulty'>;

export function labSummaries(labs: readonly Lab[]): LabSummary[] {
  return labs.map(({ slug, title, track, topics, difficulty }) => ({ slug, title, track, topics, difficulty }));
}
