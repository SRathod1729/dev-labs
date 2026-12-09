'use client';

import type { Difficulty as Level } from '@dev-labs/shared/labs';
import { ArrowRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Difficulty, Lozenge, Select, Tabs, TextField } from '../../components';

export type HubLab = {
  slug: string;
  title: string;
  track: string;
  difficulty: Level;
  topics: string[];
  /** The LLD stage, for lessons on the path. */
  stage?: string;
  state?: 'attempted' | 'solved';
  savedAt?: string;
  planned?: boolean;
};

const tabs = ['All labs', 'System design', 'LLD path', 'My drafts'];
const savedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function Row({ lab }: { lab: HubLab }) {
  const cells = <>
    <span className="row-title">{lab.title}<small>{lab.stage ?? lab.topics.slice(0, 3).join(', ')}</small></span>
    <span className="row-meta">{lab.savedAt ? `Saved ${savedDate.format(new Date(lab.savedAt))}` : lab.track}</span>
    <Difficulty level={lab.difficulty} />
    {lab.planned ? <Lozenge>Coming soon</Lozenge>
      : lab.state === 'solved' ? <Lozenge appearance="success">Solved</Lozenge>
      : lab.state === 'attempted' ? <Lozenge appearance="inprogress">Attempted</Lozenge>
      : <span className="row-action">{lab.savedAt ? 'Resume' : 'Open'} <ArrowRight size={16} aria-hidden /></span>}
  </>;
  return lab.planned
    ? <div className="row row-disabled">{cells}</div>
    : <Link className="row" href={`/labs/${lab.slug}`}>{cells}</Link>;
}

/** Every lab in one place: switch the list with tabs and narrow it with search, difficulty, and status. */
export function LabHub({ labs, drafts }: { labs: HubLab[]; drafts: HubLab[] | null }) {
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('');
  const [state, setState] = useState('');

  const source = tab === 3 ? drafts ?? [] : labs.filter(lab => tab === 0 || (tab === 1 ? lab.track === 'System design' : lab.track === 'Low-level design'));
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = source.filter(lab =>
    terms.every(term => `${lab.title} ${lab.topics.join(' ')} ${lab.stage ?? ''}`.toLowerCase().includes(term))
    && (!level || lab.difficulty === level)
    && (!state || (state === 'new' ? !lab.state && !lab.planned : lab.state === state)));
  let stage: string | undefined;

  return <section className="lab-hub" aria-label="Labs">
    <div className="lab-hub-tools">
      <TextField isCompact aria-label="Search labs" placeholder="Search labs and topics" value={query}
        onChange={event => setQuery(event.currentTarget.value)} elemBeforeInput={<Search size={16} aria-hidden />} />
      <Select isCompact aria-label="Difficulty" value={level} onChange={value => setLevel(value ?? "")}
        options={[{ label: 'Any difficulty', value: '' }, { label: 'Easy', value: 'Easy' }, { label: 'Medium', value: 'Medium' }, { label: 'Hard', value: 'Hard' }]} />
      <Select isCompact aria-label="Status" value={state} onChange={value => setState(value ?? "")}
        options={[{ label: 'Any status', value: '' }, { label: 'Not started', value: 'new' }, { label: 'Attempted', value: 'attempted' }, { label: 'Solved', value: 'solved' }]} />
    </div>
    <Tabs id="lab-hub" tabs={tabs.map((label, index) => index === 3 && drafts ? `${label} ${drafts.length}` : label)} selected={tab} onChange={setTab}>
      {tab === 3 && !drafts ? <p className="empty-state" role="status">Your drafts are temporarily unavailable. Reload the page to try again.</p>
        : !shown.length ? <p className="empty-state">{tab === 3 && !source.length ? 'No drafts yet. Open any lab and your work saves as you go.' : 'No labs match these filters.'}</p>
        : <div className="row-list">{shown.map(lab => {
          const heading = tab === 2 && lab.stage !== stage ? lab.stage : undefined;
          stage = lab.stage;
          return <div key={lab.slug + lab.title} className="lab-hub-item">
            {heading && <h3 className="lab-hub-stage ui-eyebrow">{heading}</h3>}
            <Row lab={tab === 2 ? { ...lab, stage: lab.topics.slice(0, 3).join(', ') } : lab} />
          </div>;
        })}</div>}
    </Tabs>
    <p className="lab-hub-count" aria-live="polite">{shown.length} {shown.length === 1 ? 'lab' : 'labs'}</p>
  </section>;
}
