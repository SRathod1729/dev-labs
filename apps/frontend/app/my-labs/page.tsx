import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { labs } from '@dev-labs/shared/labs';
import { clerkConfigured } from '../../auth-config';
import { AuthSetup, SiteHeader } from '../site-header';
import { LinkButton } from '../../components';

export const dynamic = 'force-dynamic';

export default async function MyLabs() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;
  const { userId, getToken } = await auth();
  if (!userId) redirect('/sign-in?redirect_url=%2Fmy-labs');
  const token = await getToken();
  const response = await fetch(`http://127.0.0.1:${process.env.LAB_API_PORT ?? 4101}/api/my-labs`, {
    cache: 'no-store', headers: { Authorization: `Bearer ${token}` },
  }).catch(() => null);
  const drafts: { lab: string; updated_at: string }[] = response?.ok ? await response.json() : [];
  return <><SiteHeader active="my-labs" /><main className="home catalog">
    <h1>My labs</h1><p>Pick up where you left off.</p>
    {!response?.ok ? <p role="status">Your drafts are temporarily unavailable.</p> : !drafts.length ?
      <p>No drafts yet. <Link href="/labs">Browse the catalog</Link> to start a lab.</p> :
      <div className="catalog-list">{drafts.map(draft => {
        const lab = labs.find(item => item.slug === draft.lab);
        return lab && <article key={lab.slug}><div><h2>{lab.title}</h2><p>Last saved <time dateTime={draft.updated_at}>{new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(draft.updated_at))}</time></p></div><LinkButton href={`/labs/${lab.slug}`}>Resume lab</LinkButton></article>;
      })}</div>}
  </main></>;
}
