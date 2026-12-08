'use client';

import { ArrowRight, Database, ExternalLink, Zap } from 'lucide-react';
import { useState } from 'react';
import { Tabs } from '../components';

const scenarios = [
  {
    label: 'Cache hit',
    source: 'Cache returns the URL',
    detail: 'The link is cached and still valid.',
    outcome: 'The service redirects the visitor without a database read.',
    icon: Zap,
  },
  {
    label: 'Cache miss',
    source: 'Database returns the URL',
    detail: 'The cache has no entry for this valid link.',
    outcome: 'The service reads the database, fills the cache, and redirects the visitor.',
    icon: Database,
  },
];

export function RedirectPreview() {
  const [selected, setSelected] = useState(0);
  const { source, detail, outcome, icon: SourceIcon } = scenarios[selected];

  return <div className="redirect-preview">
    <Tabs id="redirect-path" tabs={scenarios.map(({ label }) => label)} selected={selected} onChange={setSelected}>
      <div className="redirect-result" aria-live="polite">
        <ol className="redirect-flow" aria-label="Request path">
          <li><span>Incoming request</span><code>GET /abc123</code></li>
          <li className="redirect-lookup">
            <ArrowRight className="redirect-arrow" size={16} aria-hidden />
            <span><SourceIcon size={16} aria-hidden /> Lookup</span>
            <strong>{source}</strong>
          </li>
          <li>
            <ArrowRight className="redirect-arrow" size={16} aria-hidden />
            <span><ExternalLink size={16} aria-hidden /> Response</span>
            <strong>Redirect to the original URL</strong>
          </li>
        </ol>
        <p className="redirect-explanation"><strong>{detail}</strong> {outcome}</p>
      </div>
    </Tabs>
  </div>;
}
