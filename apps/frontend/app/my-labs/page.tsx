import { clerkConfigured } from '../../auth-config';
import { AuthSetup, SiteHeader } from '../site-header';
import { SavedLabs } from './saved-labs';

export const dynamic = 'force-dynamic';

export default function MyLabs() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;

  return <>
    <SiteHeader active="my-labs" />
    <main className="home catalog">
      <h1>My labs</h1>
      <p>Pick up where you left off.</p>
      <SavedLabs />
    </main>
  </>;
}
