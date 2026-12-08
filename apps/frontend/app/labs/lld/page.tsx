import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { lldLabs, lldModules } from '@dev-labs/shared/labs';
import { Heading, LinkButton, Lozenge } from '../../../components';
import { SiteHeader } from '../../site-header';

export const metadata: Metadata = { title: 'Low-level design labs' };

const difficultyAppearance = { Easy: 'success', Medium: 'moved', Hard: 'removed' } as const;

export default function LldCatalog() {
  return <>
    <SiteHeader active="labs" />
    <main className="home lld-catalog">
      <header className="page-header">
        <div>
          <Heading size="xlarge" as="h1">Low-level design labs</Heading>
          <p>Practice object modeling, design patterns, and machine-coding problems. Sketch the design in UML, then write your TypeScript contracts.</p>
          <p>{lldModules.length} modules &middot; {lldLabs.length} exercises</p>
        </div>
        <LinkButton appearance="primary" href={`/labs/${lldModules[0].lessons[0].slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>Start the first lab</LinkButton>
      </header>

      <nav aria-label="LLD modules" className="lld-module-nav">
        <ul>{lldModules.map(module => <li key={module.id}><a href={`#${module.id}`}>{module.title}</a></li>)}</ul>
      </nav>

      {lldModules.map(module => <section className="lld-module" key={module.id} id={module.id} aria-labelledby={`${module.id}-title`}>
        <Heading size="large" as="h2" id={`${module.id}-title`}>{module.title}</Heading>
        <div className="catalog-list">
          {module.lessons.map(lab => <article key={lab.slug}>
            <div>
              <Heading size="small" as="h3">{lab.title}</Heading>
              <p>{lab.intro}</p>
            </div>
            <div className="lld-lesson-actions">
              <Lozenge appearance={difficultyAppearance[lab.difficulty]}>{lab.difficulty}</Lozenge>
              <LinkButton appearance="subtle" href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>Open lab<span className="sr-only">: {lab.title}</span></LinkButton>
            </div>
          </article>)}
        </div>
      </section>)}
    </main>
  </>;
}
