import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { getCatalog } from '@dev-labs/shared/content';
import { SiteHeader } from '../site-header';
import { Difficulty, Heading, LinkButton, Lozenge } from '../../components';

export const metadata: Metadata = { title: 'Lab catalog' };

export default function Catalog() {
  const { lldLabs, lldModules, plannedLabs, systemLabs } = getCatalog();
  const plannedSystem = plannedLabs.filter(lab => lab.track === 'System design');
  return <>
    <SiteHeader active="labs" />
    <main className="home learning-catalog">
      <header className="page-header">
        <div>
          <Heading size="xlarge" as="h1">Lab catalog</Heading>
          <p>Choose a design problem, sketch your approach, and review the trade-offs in the lab workspace.</p>
        </div>
      </header>

      <section className="catalog-track" id="system-design" aria-labelledby="system-design-title">
        <div className="catalog-track-intro">
          <span className="ui-eyebrow">Track · {systemLabs.length} available</span>
          <Heading size="large" as="h2" id="system-design-title">System design</Heading>
          <p>Map how services, storage, and clients fit together. Use the architecture canvas to trace requests and reason about scale.</p>
        </div>
        <div className="row-list">
          {systemLabs.map(lab => <Link className="row" key={lab.slug} href={`/labs/${lab.slug}`}>
            <span className="row-title">{lab.title}<small>{lab.topics.join(', ')}</small></span>
            <Difficulty level={lab.difficulty} />
            <span className="row-action">Open <ArrowRight size={16} aria-hidden /></span>
          </Link>)}
          {plannedSystem.map(lab => <div className="row row-disabled" key={lab.title}>
            <span className="row-title">{lab.title}<small>{lab.topics.join(', ')}</small></span>
            <Difficulty level={lab.difficulty} />
            <Lozenge>Coming soon</Lozenge>
          </div>)}
        </div>
      </section>

      <section className="catalog-track" aria-labelledby="low-level-design">
        <div className="catalog-track-intro">
          <span className="ui-eyebrow">Track · {lldModules.length} modules · {lldLabs.length} exercises</span>
          <Heading size="large" as="h2" id="low-level-design">Low-level design</Heading>
          <p>Model classes, trace how objects collaborate, and write TypeScript contracts for interview-style problems.</p>
          <LinkButton href="/labs/lld" iconAfter={<ArrowRight size={16} aria-hidden />}>Browse all exercises</LinkButton>
        </div>
        <div className="row-list">
          {lldModules.map(module => <Link className="row" key={module.id} href={`/labs/lld#${module.id}`}>
            <span className="row-title">{module.title}</span>
            <span className="row-meta">{module.lessons.length} {module.lessons.length === 1 ? 'exercise' : 'exercises'}</span>
            <span className="row-action">View <ArrowRight size={16} aria-hidden /></span>
          </Link>)}
        </div>
      </section>
    </main>
  </>;
}
