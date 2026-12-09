'use client';

import type { Difficulty } from '@dev-labs/shared/labs';
import Link from 'next/link';
import { useState, type KeyboardEvent } from 'react';

export type MapNode = {
  id: string;
  label: string;
  sub: string;
  info: string;
  x: number;
  y: number;
  width: number;
  badge?: string;
  labs: { slug: string; title: string; difficulty: Difficulty }[];
};

const edges = [
  'M150 235 H262', 'M392 235 H470',
  'M600 205 L700 120', 'M600 235 H700', 'M600 265 L700 350',
  'M830 120 L900 235', 'M830 350 L900 235',
];

/** An architecture map: each component opens the labs that practice it. */
export function SystemMap({ nodes, initial }: { nodes: MapNode[]; initial: string }) {
  const [selected, setSelected] = useState(initial);
  const node = nodes.find(item => item.id === selected) ?? nodes[0];
  const choose = (id: string) => (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected(id); }
  };

  return <div className="landing-map-frame">
    <div className="landing-map">
      <svg viewBox="0 0 1040 470" role="group" aria-label="System map. Each component shows the labs that practice it.">
        {edges.map(path => <path key={path} className="landing-map-edge" d={path} />)}
        <path className="landing-map-flow" d="M150 235 H262 M392 235 H470 M600 205 L700 120" />
        {nodes.map(item => <g key={item.id} className={item.id === node.id ? 'landing-map-node active' : 'landing-map-node'}
          tabIndex={0} role="button" aria-pressed={item.id === node.id} aria-label={`${item.label}: show labs`}
          onClick={() => setSelected(item.id)} onKeyDown={choose(item.id)}>
          <rect className="body" x={item.x} y={item.y} width={item.width} height={60} rx={10} />
          <text x={item.x + item.width / 2} y={item.y + 27} textAnchor="middle">{item.label}</text>
          <text className="sub" x={item.x + item.width / 2} y={item.y + 45} textAnchor="middle">{item.sub}</text>
          {item.badge && <g className="badge">
            <rect x={item.x + item.width - 34} y={item.y - 9} width={36} height={16} rx={4} />
            <text x={item.x + item.width - 16} y={item.y + 3} textAnchor="middle">{item.badge}</text>
          </g>}
        </g>)}
      </svg>
      <div className="landing-map-card" aria-live="polite">
        <h3>{node.label}</h3>
        <p>{node.info}</p>
        {node.labs.map(lab => <Link key={lab.slug} href={`/labs/${lab.slug}`}>{lab.title}<span>{lab.difficulty} →</span></Link>)}
      </div>
    </div>
    <p className="landing-map-caption">Click a component to see the labs that practice it, or use Tab and Enter.</p>
  </div>;
}
