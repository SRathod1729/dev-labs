import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { getCatalog } from '@dev-labs/shared/content';
import { Heading, LinkButton } from '../../../components';
import { SiteHeader } from '../../site-header';
import { getProgress } from '../../server-api';
import { LearningPath, type Stage } from './learning-path';

export const metadata: Metadata = { title: 'Low-level design path' };

export default async function LldCatalog() {
  const { lldLabs, lldModules } = getCatalog();
  const stages: Stage[] = lldModules.map(({ id, title, lessons }) => ({
    id, title, lessons: lessons.map(({ slug, title, difficulty, intro }) => ({ slug, title, difficulty, intro })),
  }));
  const progress = await getProgress();
  return <>
    <SiteHeader active="lld" />
    <main className="home learning-catalog lld-catalog">
      <LinkButton appearance="subtle" spacing="compact" className="catalog-back" href="/labs" iconBefore={<ArrowLeft size={16} aria-hidden />}>Problems</LinkButton>
      <header className="page-header">
        <div>
          <span className="ui-eyebrow">Learning path · {stages.length} stages · {lldLabs.length} lessons</span>
          <Heading size="xlarge" as="h1">Low-level design</Heading>
          <p>Go from reading diagrams to machine-coding case studies, one stage at a time. Each lesson is modeled on the canvas and coded in the language you choose.</p>
        </div>
      </header>
      <LearningPath stages={stages} progress={progress} />
    </main>
  </>;
}
