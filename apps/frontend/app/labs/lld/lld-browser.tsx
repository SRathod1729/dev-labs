'use client';

import type { Lab } from '@dev-labs/shared/labs';
import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { Button, Heading, LinkButton, Lozenge, Select, TextField } from '../../../components';

type ModuleSummary = {
  id: string;
  title: string;
  lessons: Pick<Lab, 'slug' | 'title' | 'intro' | 'difficulty'>[];
};

const difficultyAppearance = { Easy: 'success', Medium: 'moved', Hard: 'removed' } as const;
const difficultyOptions = Object.keys(difficultyAppearance).map(value => ({ value, label: value }));

export function LldBrowser({ modules }: { modules: ModuleSummary[] }) {
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<string | null>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = modules.map(module => ({
    ...module,
    lessons: module.lessons.filter(lab =>
      (!difficulty || lab.difficulty === difficulty) &&
      terms.every(term => `${lab.title} ${lab.intro} ${module.title}`.toLowerCase().includes(term))),
  })).filter(module => module.lessons.length);
  const matches = results.reduce((total, module) => total + module.lessons.length, 0);

  return <div className="lld-browser">
    {results.length > 0 && <nav aria-label="LLD modules" className="lld-module-nav">
      <Heading size="small" as="h2">Modules</Heading>
      <ul>{results.map(module => <li key={module.id}>
        <a href={`#${module.id}`}><span>{module.title}</span><span className="lld-module-count">{module.lessons.length}</span></a>
      </li>)}</ul>
    </nav>}
    <div className="lld-results">
      <div className="lld-filters" role="search" aria-label="Find LLD exercises">
        <TextField type="search" aria-label="Search exercises" placeholder="Search exercises"
          value={query} onChange={event => setQuery(event.target.value)}
          elemBeforeInput={<Search size={16} aria-hidden />} />
        <Select aria-label="Difficulty" options={difficultyOptions} value={difficulty} onChange={setDifficulty} placeholder="All difficulties" />
        {(query || difficulty) && <Button appearance="subtle" onClick={() => { setQuery(''); setDifficulty(null); }}>Clear filters</Button>}
      </div>
      <p className="lld-result-count" role="status">{matches} {matches === 1 ? 'exercise' : 'exercises'}</p>
      {results.length === 0 ? <p className="lld-empty">No exercises match your filters.</p> : results.map(module =>
        <section className="lld-module" key={module.id} id={module.id} aria-labelledby={`${module.id}-title`}>
          <Heading size="large" as="h2" id={`${module.id}-title`}>{module.title}</Heading>
          <div className="lld-exercise-list">
            <table className="lld-exercise-table" aria-labelledby={`${module.id}-title`}>
              <thead><tr><th scope="col">Exercise</th><th scope="col">Difficulty</th><th scope="col"><span className="sr-only">Open exercise</span></th></tr></thead>
              <tbody>{module.lessons.map(lab => <tr key={lab.slug}>
                <th scope="row"><span>{lab.title}</span><p>{lab.intro}</p><span className="lld-mobile-difficulty"><Lozenge appearance={difficultyAppearance[lab.difficulty]}>{lab.difficulty}</Lozenge></span></th>
                <td><Lozenge appearance={difficultyAppearance[lab.difficulty]}>{lab.difficulty}</Lozenge></td>
                <td><LinkButton appearance="subtle" spacing="compact" href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>Open<span className="sr-only"> {lab.title}</span></LinkButton></td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>)}
    </div>
  </div>;
}
