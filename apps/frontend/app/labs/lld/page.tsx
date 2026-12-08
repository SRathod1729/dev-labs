import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getCatalog } from '@dev-labs/shared/content';
import { Heading, LinkButton } from '../../../components';
import { SiteHeader } from '../../site-header';
import { LldBrowser } from './lld-browser';

export const metadata: Metadata = { title: 'Low-level design labs' };

export default function LldCatalog() {
  const { lldLabs, lldModules } = getCatalog();
  const modules = lldModules.map(({ id, title, lessons }) => ({
    id, title, lessons: lessons.map(({ slug, title, difficulty, intro }) => ({ slug, title, difficulty, intro })),
  }));
  return <>
    <SiteHeader active="lld" />
    <main className="home learning-catalog lld-catalog">
      <LinkButton appearance="subtle" spacing="compact" className="catalog-back" href="/labs" iconBefore={<ArrowLeft size={16} aria-hidden />}>Lab catalog</LinkButton>
      <header className="page-header">
        <div>
          <span className="ui-eyebrow">Track · {lldModules.length} modules · {lldLabs.length} exercises</span>
          <Heading size="xlarge" as="h1">Low-level design labs</Heading>
          <p>Practice with UML diagrams and TypeScript, from your first class to full machine-coding exercises.</p>
        </div>
        <LinkButton appearance="primary" href={`/labs/${lldModules[0].lessons[0].slug}`}iconAfter={<ArrowRight size={16} aria-hidden />}>Start the first lab</LinkButton>
      </header>
      <LldBrowser modules={modules} />
    </main>
  </>;
}
