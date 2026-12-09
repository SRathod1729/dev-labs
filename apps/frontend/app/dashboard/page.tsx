import { auth, currentUser } from '@clerk/nextjs/server';
import { getCatalog } from '@dev-labs/shared/content';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { clerkConfigured } from '../../auth-config';
import { Difficulty, Heading, Lozenge } from '../../components';
import { labSummaries } from '../my-labs/lab-summary';
import { loadSavedLabs, ResumeLab } from '../my-labs/saved-labs';
import { AuthSetup, SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;
  if (!(await auth()).userId) redirect('/sign-in');
  const { labs, lldLabs, plannedLabs, systemLabs } = getCatalog();
  const summaries = labSummaries(labs);
  const [user, drafts] = await Promise.all([currentUser(), loadSavedLabs(summaries)]);
  const rows = [
    ...systemLabs.map(lab => ({ title: lab.title, track: lab.track, difficulty: lab.difficulty, href: `/labs/${lab.slug}` as string | undefined })),
    ...plannedLabs.filter(lab => lab.track === 'System design').map(lab => ({ title: lab.title, track: lab.track, difficulty: lab.difficulty, href: undefined })),
  ];

  return <>
    <SiteHeader active="dashboard" />
    <main className="home dashboard">
      <header className="page-header">
        <div>
          <Heading size="xlarge" as="h1">{user?.firstName ? `Welcome back, ${user.firstName}` : 'Home'}</Heading>
          <p>Pick up a draft or start a new lab.</p>
        </div>
      </header>

      <ResumeLab labs={summaries} firstLab={labs[0].slug} drafts={drafts} />

      <section aria-labelledby="labs-heading">
        <div className="section-head">
          <Heading size="small" as="h2" id="labs-heading">System design</Heading>
          <Link href="/labs">View catalog</Link>
        </div>
        <div className="row-list">{rows.map(row => {
          const cells = <>
            <span className="row-title">{row.title}</span>
            <span className="row-meta">{row.track}</span>
            <Difficulty level={row.difficulty} />
            {row.href ? <span className="row-action">Open <ArrowRight size={16} aria-hidden /></span> : <Lozenge>Coming soon</Lozenge>}
          </>;
          return row.href
            ? <Link className="row" key={row.title} href={row.href}>{cells}</Link>
            : <div className="row row-disabled" key={row.title}>{cells}</div>;
        })}</div>
      </section>

      <section aria-labelledby="lld-heading">
        <div className="section-head">
          <Heading size="small" as="h2" id="lld-heading">Low-level design</Heading>
          <Link href="/labs/lld">View all {lldLabs.length}</Link>
        </div>
        <div className="row-list">{lldLabs.slice(0, 4).map(lab => <Link className="row" key={lab.slug} href={`/labs/${lab.slug}`}>
          <span className="row-title">{lab.title}</span>
          <span className="row-meta">{lab.track}</span>
          <Difficulty level={lab.difficulty} />
          <span className="row-action">Open <ArrowRight size={16} aria-hidden /></span>
        </Link>)}</div>
      </section>
    </main>
  </>;
}
