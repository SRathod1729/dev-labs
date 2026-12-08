'use client';

import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { componentGroups, type ArchitectureComponent } from './components';

export default function ComponentPalette({ onClose, onInsert }: {
  onClose: () => void;
  onInsert: (component: ArchitectureComponent) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = componentGroups.filter(group => !category || group.name === category).map(group => ({
    ...group,
    components: group.components.filter(component =>
      terms.every(term => `${component.name} ${component.description} ${component.keywords} ${group.name}`.toLowerCase().includes(term)),
    ),
  })).filter(group => group.components.length > 0);

  return <aside className="component-palette" id="hld-components" aria-labelledby="hld-components-title" onKeyDown={event => { if (event.key === 'Escape') onClose(); }}>
    <div className="palette-heading">
      <h2 id="hld-components-title">Architecture components</h2>
      <button className="icon" aria-label="Close components" onClick={onClose}><X size={16} /></button>
    </div>
    <div className="palette-filters">
      <label className="palette-search"><Search size={15} /><input type="search" aria-label="Search components" placeholder="Search components" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <select aria-label="Component category" value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">All categories</option>
        {componentGroups.map(group => <option key={group.name}>{group.name}</option>)}
      </select>
    </div>
    <div className="palette-list">
      {!matching.length && <p role="status">No matching components.</p>}
      {matching.map(group => <section key={group.name}>
        <h3>{group.name}</h3>
        {group.components.map(component => <button key={component.name} className="palette-component"
          onClick={() => onInsert(component)} aria-label={`Insert ${component.name}`}>
          <span aria-hidden="true" className={`component-preview ${component.boundary ? 'preview-boundary' : ''} ${component.actor ? 'preview-actor' : ''}`}
            style={{ backgroundColor: component.fill, borderColor: component.color }} />
          <span><strong>{component.name}</strong><small>{component.description}</small></span>
        </button>)}
      </section>)}
    </div>
  </aside>;
}
