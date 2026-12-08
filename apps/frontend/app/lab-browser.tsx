'use client';

import { Search } from 'lucide-react';
import { labs, plannedLabs } from '@dev-labs/shared/labs';
import { useState } from 'react';
import { LinkButton, Lozenge, Select, Tabs, TextField } from '../components';

const tracks = ['All labs', 'System design', 'Low-level design'];
const difficulties = ['Easy', 'Medium', 'Hard'].map(value => ({ label: value, value }));
const rows = [
  ...labs.map(lab => ({ ...lab, href: `/labs/${lab.slug}` as string | undefined })),
  ...plannedLabs.map(lab => ({ ...lab, href: undefined })),
];
const difficultyAppearance = { Easy: 'success', Medium: 'moved', Hard: 'removed' } as const;

export function LabBrowser() {
  const [track, setTrack] = useState(0);
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<string | null>(null);
  const search = query.trim().toLowerCase();

  const visible = rows.filter(row =>
    (track === 0 || row.track === tracks[track]) &&
    (!difficulty || row.difficulty === difficulty) &&
    (!search || [row.title, ...row.topics].some(text => text.toLowerCase().includes(search))));

  return <Tabs id="lab-tracks" tabs={tracks} selected={track} onChange={setTrack}>
    <div className="lab-filters">
      <TextField className="lab-search" isCompact aria-label="Search labs" placeholder="Search by title or topic"
        elemBeforeInput={<Search size={16} />} value={query} onChange={event => setQuery(event.currentTarget.value)} />
      <Select className="lab-difficulty" isCompact aria-label="Difficulty" placeholder="Any difficulty"
        options={difficulties} value={difficulty} onChange={setDifficulty} />
    </div>
    {visible.length ? <table className="lab-table">
      <thead><tr><th>Lab</th><th>Track</th><th>Difficulty</th><th>Topics</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead>
      <tbody>{visible.map(row => <tr key={row.title}>
        <td><strong>{row.title}</strong></td>
        <td>{row.track}</td>
        <td><Lozenge appearance={difficultyAppearance[row.difficulty]}>{row.difficulty}</Lozenge></td>
        <td className="topics">{row.topics.join(', ')}</td>
        <td>{row.href ? <Lozenge appearance="inprogress">Available</Lozenge> : <Lozenge>Coming soon</Lozenge>}</td>
        <td>{row.href && <LinkButton appearance="subtle" href={row.href}>Open</LinkButton>}</td>
      </tr>)}</tbody>
    </table> : <p className="empty-state">No labs match these filters.</p>}
  </Tabs>;
}
