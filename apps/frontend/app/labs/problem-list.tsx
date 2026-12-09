'use client';

import { useAuth } from '@clerk/nextjs';
import type { Difficulty as Level, PlannedLab, Track } from '@dev-labs/shared/labs';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button, Difficulty, Select, Tabs, TextField } from '../../components';
import { StatusIcon, statusLabel, useProgress, type Status } from './progress';

export type ProblemRow = {
  slug: string;
  title: string;
  topics: readonly string[];
  difficulty: Level;
  track: Track;
  /** System design, or the LLD module the lab belongs to. */
  group: string;
  companies: readonly string[];
  /** Service labs run as an HTTP service under load; program labs run as code. */
  kind: 'service' | 'program';
};

const tracks = ['All', 'System design', 'Low-level design'] as const;
const difficultyOptions = (['Easy', 'Medium', 'Hard'] as const).map(value => ({ value, label: value }));
const statusOptions = (['todo', 'attempted', 'solved'] as const).map(value => ({ value, label: statusLabel[value] }));

/** The problem list with Clerk's token for reading progress. */
export function ProblemListWithAccount(props: { problems: readonly ProblemRow[]; planned: readonly PlannedLab[] }) {
  const { getToken } = useAuth();
  return <ProblemList {...props} getToken={getToken} />;
}

/** Every lab as a filterable list, grouped by LLD module when that track is selected. */
export function ProblemList({ problems, planned, getToken }: {
  problems: readonly ProblemRow[];
  planned: readonly PlannedLab[];
  getToken?: () => Promise<string | null>;
}) {
  const progress = useProgress(getToken);
  const [track, setTrack] = useState(0);
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const companyOptions = [...new Set(problems.flatMap(problem => problem.companies))]
    .sort().map(value => ({ value, label: value }));
  const [status, setStatus] = useState<string | null>(null);
  const statusOf = (slug: string): Status => progress?.[slug] ?? 'todo';

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = problems.filter(problem =>
    (track === 0 || problem.track === tracks[track]) &&
    (!difficulty || problem.difficulty === difficulty) &&
    (!company || problem.companies.includes(company)) &&
    (!status || statusOf(problem.slug) === status) &&
    terms.every(term => `${problem.title} ${problem.topics.join(' ')} ${problem.group} ${problem.companies.join(' ')}`.toLowerCase().includes(term)));

  // Group consecutive rows by group, so LLD shows its modules in order.
  const groups = useMemo(() => {
    const result: { name: string; rows: ProblemRow[] }[] = [];
    for (const row of visible) {
      if (result.at(-1)?.name !== row.group) result.push({ name: row.group, rows: [] });
      result.at(-1)!.rows.push(row);
    }
    return result;
  }, [visible]);

  const counts = { solved: 0, attempted: 0 };
  for (const problem of problems) {
    const value = statusOf(problem.slug);
    if (value !== 'todo') counts[value]++;
  }
  const trackTabs = tracks.map(name => `${name} ${name === 'All' ? problems.length : problems.filter(problem => problem.track === name).length}`);
  const filtered = Boolean(query || difficulty || status || company);

  return <>
    <dl className="problem-summary" aria-live="polite">
      <div><dt>Solved</dt><dd className="solved">{progress ? counts.solved : '–'}</dd></div>
      <div><dt>Attempted</dt><dd className="attempted">{progress ? counts.attempted : '–'}</dd></div>
      <div><dt>Problems</dt><dd>{problems.length}</dd></div>
    </dl>

    <Tabs id="problem-tracks" tabs={trackTabs} selected={track} onChange={index => { setTrack(index); if (index === 1) setCompany(null); }}>
      <div className="problem-filters" role="search" aria-label="Filter problems">
        <TextField isCompact type="search" aria-label="Search problems" placeholder="Search by title, topic, or company"
          value={query} onChange={event => setQuery(event.currentTarget.value)} elemBeforeInput={<Search size={16} aria-hidden />} />
        <Select isCompact aria-label="Difficulty" placeholder="Any difficulty" options={difficultyOptions} value={difficulty} onChange={setDifficulty} />
        <Select isCompact aria-label="Status" placeholder="Any status" options={statusOptions} value={status} onChange={setStatus} />
        {track !== 1 && companyOptions.length > 0 &&
          <Select isCompact aria-label="Company" placeholder="Any company" options={companyOptions} value={company}
            onChange={value => { setCompany(value); if (value) setTrack(2); }} />}
        {filtered && <Button appearance="subtle" spacing="compact" onClick={() => { setQuery(''); setDifficulty(null); setStatus(null); setCompany(null); }}>Clear</Button>}
      </div>

      {company && <p className="problem-topics">Company tags come from public community lists. Each exercise links to its sources.</p>}
      {visible.length === 0 ? <p className="empty-state">No problems match these filters.</p>
        : <table className="problem-table">
          <thead><tr>
            <th scope="col"><span className="sr-only">Status</span></th>
            <th scope="col">Problem</th>
            <th scope="col">Format</th>
            <th scope="col">Difficulty</th>
          </tr></thead>
          {groups.map(group => {
            const done = group.rows.filter(row => statusOf(row.slug) !== 'todo').length;
            return <tbody key={group.name}>
              <tr className="problem-group">
                <th scope="colgroup" colSpan={4}>
                  <span>{group.name}</span>
                  {progress && <span className="problem-group-progress">{done} of {group.rows.length} started</span>}
                </th>
              </tr>
              {group.rows.map(row => <tr key={row.slug}>
                <td><StatusIcon status={statusOf(row.slug)} /></td>
                <td>
                  <Link href={`/labs/${row.slug}`} className="problem-title">{row.title}</Link>
                  <span className="problem-topics">{row.topics.filter(topic => topic !== row.title).join(' · ')}</span>
                  {row.companies.length > 0 && <span className="problem-topics">Community tags · {row.companies.join(' · ')}</span>}
                </td>
                <td><span className="problem-kind">{row.kind === 'service' ? 'HTTP service' : 'Design + code'}</span></td>
                <td><Difficulty level={row.difficulty} /></td>
              </tr>)}
            </tbody>;
          })}
        </table>}

      {planned.length > 0 && !filtered && <section className="problem-roadmap" aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading">On the roadmap</h2>
        <ul>{planned.filter(lab => track === 0 || lab.track === tracks[track]).map(lab => <li key={lab.title}>
          <span>{lab.title}</span><span>{lab.track}</span><Difficulty level={lab.difficulty} />
        </li>)}</ul>
      </section>}
    </Tabs>
  </>;
}
