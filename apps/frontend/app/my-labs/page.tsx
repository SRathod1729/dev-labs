import { clerkConfigured } from '../../auth-config';
import { Heading } from '../../components';
import { AuthSetup, SiteHeader } from '../site-header';
import { getCatalog } from '@dev-labs/shared/content';
import { labSummaries } from './lab-summary';
import { loadSavedLabs, SavedLabs } from './saved-labs';

export const dynamic = 'force-dynamic';

export default async function MyLabs() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;

  return <>
    <SiteHeader active="my-labs" />
    <main className="home dashboard">
      <header className="page-header">
        <div>
          <Heading size="xlarge" as="h1">My labs</Heading>
          <p>Every lab you have saved, newest first.</p>
        </div>
      </header>
      <SavedLabs drafts={await loadSavedLabs(labSummaries(getCatalog().labs))} />
    </main>
  </>;
}
