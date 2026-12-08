import { auth, currentUser } from '@clerk/nextjs/server';
import { labs, lldLabs, plannedLabs, systemLabs } from '@dev-labs/shared/labs';
import { ArrowRight, BookOpen } from 'lucide-react';
import { redirect } from 'next/navigation';
import { clerkConfigured } from '../../auth-config';
import { Heading, LinkButton, Lozenge, type LozengeAppearance } from '../../components';
import { SavedLabs } from '../my-labs/saved-labs';
import { AuthSetup, SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

const difficulty: Record<string, LozengeAppearance> = { Easy: 'success', Medium: 'moved', Hard: 'removed' };

const rows = [
  ...systemLabs.map(lab => ({ title: lab.title, track: lab.track, difficulty: lab.difficulty, href: `/labs/${lab.slug}` })),
  ...plannedLabs.map(lab => ({ title: lab.title, track: lab.track, difficulty: lab.difficulty, href: undefined })),
];
const tracks = [...new Set(rows.map(row => row.track))];

export default async function Dashboard() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;
  if (!(await auth()).userId) redirect('/sign-in');
  const user = await currentUser();

  return <>
    <SiteHeader active="dashboard" />
    <main className="home dashboard">
      <header className="page-header">
        <div>
          <Heading size="large" as="h1">{user?.firstName ? `Welcome back, ${user.firstName}` : 'Dashboard'}</Heading>
          <p>Pick up a draft or start a new lab.</p>
        </div>
        <LinkButton appearance="primary" href="/labs" iconBefore={<BookOpen size={16} aria-hidden />}>Browse labs</LinkButton>
      </header>

      <div className="dashboard-layout">
        <div className="dashboard-main">
          <section aria-labelledby="drafts-heading">
            <Heading size="small" as="h2" id="drafts-heading">Continue where you left off</Heading>
            <SavedLabs />
          </section>

          <section aria-labelledby="labs-heading">
            <Heading size="small" as="h2" id="labs-heading">Labs</Heading>
            <table className="lab-table">
              <thead><tr><th scope="col">Lab</th><th scope="col">Track</th><th scope="col">Difficulty</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
              <tbody>{rows.map(row => <tr key={row.title}>
                <td>{row.title}</td>
                <td>{row.track}</td>
                <td><Lozenge appearance={difficulty[row.difficulty]}>{row.difficulty}</Lozenge></td>
                <td>{row.href ? <Lozenge appearance="inprogress">Available</Lozenge> : <Lozenge>Coming soon</Lozenge>}</td>
                <td>{row.href && <LinkButton spacing="compact" href={row.href} iconAfter={<ArrowRight size={16} aria-hidden />}>Open</LinkButton>}</td>
              </tr>)}</tbody>
            </table>
          </section>
        </div>

        <aside className="details-panel" aria-labelledby="details-heading">
          <Heading size="xsmall" as="h2" id="details-heading">Catalog</Heading>
          <dl>
            <div><dt>Available labs</dt><dd>{labs.length}</dd></div>
            <div><dt>Low-level design</dt><dd><LinkButton appearance="subtle" href="/labs/lld">Explore {lldLabs.length} LLD labs</LinkButton></dd></div>
            <div><dt>Coming soon</dt><dd>{plannedLabs.length}</dd></div>
            <div><dt>Tracks</dt><dd>{tracks.join(', ')}</dd></div>
          </dl>
        </aside>
      </div>
    </main>
  </>;
}
