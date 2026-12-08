import type { Metadata } from 'next';
import { ArrowRight, Braces, Network } from 'lucide-react';
import { lldLabs, lldModules, systemLabs } from '@dev-labs/shared/labs';
import { SiteHeader } from '../site-header';
import { Heading, LinkButton, Lozenge } from '../../components';

export const metadata: Metadata = { title: 'Lab catalog' };

export default function Catalog() {
  return <>
    <SiteHeader active="labs" />
    <main className="home learning-catalog">
      <header className="learning-header">
        <div>
          <Heading size="xxlarge" as="h1">Lab catalog</Heading>
          <p>Choose a design problem, sketch your approach, and review the trade-offs in the lab workspace.</p>
        </div>
      </header>

      <div className="catalog-tracks">
        <section className="catalog-track" aria-labelledby="system-design">
          <span className="catalog-track-icon catalog-track-icon-system"><Network size={20} aria-hidden /></span>
          <Heading size="large" as="h2" id="system-design">System design</Heading>
          <p>Map how services, storage, and clients fit together. Use the architecture canvas to trace requests and reason about scale.</p>
          <div className="catalog-track-labs">
            {systemLabs.map(lab => <article className="catalog-featured-lab" key={lab.slug}>
              <div className="catalog-featured-title">
                <Heading size="small" as="h3">{lab.title}</Heading>
                <Lozenge appearance="success">{lab.difficulty}</Lozenge>
              </div>
              <p>{lab.intro}</p>
              <LinkButton appearance="subtle" href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>Open lab</LinkButton>
            </article>)}
          </div>
        </section>

        <section className="catalog-track" aria-labelledby="low-level-design">
          <span className="catalog-track-icon catalog-track-icon-lld"><Braces size={20} aria-hidden /></span>
          <Heading size="large" as="h2" id="low-level-design">Low-level design</Heading>
          <p>Model classes, trace how objects collaborate, and write TypeScript contracts for interview-style problems.</p>
          <dl className="catalog-track-facts">
            <div><dt>Modules</dt><dd>{lldModules.length}</dd></div>
            <div><dt>Exercises</dt><dd>{lldLabs.length}</dd></div>
          </dl>
          <div className="catalog-track-action">
            <LinkButton appearance="primary" href="/labs/lld" iconAfter={<ArrowRight size={16} aria-hidden />}>Explore LLD labs</LinkButton>
          </div>
        </section>
      </div>
    </main>
  </>;
}
