import type { Metadata } from 'next';
import { getCatalog } from '@dev-labs/shared/content';
import { clerkConfigured } from '../../auth-config';
import { Heading } from '../../components';
import { SiteHeader } from '../site-header';
import { ProblemList, ProblemListWithAccount, type ProblemRow } from './problem-list';

export const metadata: Metadata = { title: 'Problems' };

export default function Catalog() {
  const { systemLabs, lldModules, plannedLabs } = getCatalog();
  const row = (group: string) => (lab: (typeof systemLabs)[number]): ProblemRow => ({
    slug: lab.slug, title: lab.title, topics: lab.topics, difficulty: lab.difficulty, track: lab.track, group,
    companies: lab.interview?.reports.map(({ company }) => company) ?? [],
    kind: lab.service ? 'service' : 'program',
  });
  const problems = [
    ...systemLabs.map(row('System design')),
    ...lldModules.flatMap(module => module.lessons.map(row(module.title))),
  ];
  const List = clerkConfigured() ? ProblemListWithAccount : ProblemList;

  return <>
    <SiteHeader active="labs" />
    <main className="home learning-catalog problems-page">
      <header className="page-header">
        <div>
          <Heading size="xlarge" as="h1">Problems</Heading>
          <p>System design problems run as real services under load. Low-level design problems are modeled and coded in the language you choose.</p>
        </div>
      </header>
      <List problems={problems} planned={plannedLabs} />
    </main>
  </>;
}
