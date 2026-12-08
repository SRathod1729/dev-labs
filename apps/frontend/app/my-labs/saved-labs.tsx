'use client';

import { useAuth } from '@clerk/nextjs';
import { labs } from '@dev-labs/shared/labs';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, LinkButton } from '../../components';

type Draft = { lab: string; updated_at: string };
type DraftState =
  | { status: 'loading' | 'expired' | 'error' }
  | { status: 'ready'; drafts: Draft[] };

const savedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

export function SavedLabs() {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  if (!isLoaded) return <p role="status">Checking your session…</p>;
  if (!isSignedIn) return <LinkButton appearance="primary" href="/sign-in">Sign in to see your labs</LinkButton>;

  return <DraftList key={userId} getToken={getToken} />;
}

function DraftList({ getToken }: { getToken: () => Promise<string | null> }) {
  const [state, setState] = useState<DraftState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    const deadline = AbortSignal.timeout(10000);
    const signal = AbortSignal.any([request.signal, deadline]);
    const update = (next: DraftState) => {
      if (!request.signal.aborted) setState(next);
    };
    const timedOut = () => update({ status: 'error' });
    deadline.addEventListener('abort', timedOut);

    async function load() {
      try {
        const token = await getToken();
        if (signal.aborted) return;
        if (!token) {
          update({ status: 'expired' });
          return;
        }
        const response = await fetch('/api/my-labs', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });
        if (response.status === 401) {
          update({ status: 'expired' });
          return;
        }
        if (!response.ok) throw new Error('Draft request failed.');
        update({ status: 'ready', drafts: await response.json() });
      } catch {
        update({ status: 'error' });
      } finally {
        deadline.removeEventListener('abort', timedOut);
      }
    }
    void load();

    return () => {
      deadline.removeEventListener('abort', timedOut);
      request.abort();
    };
  }, [attempt, getToken]);

  if (state.status === 'loading') return <p role="status">Loading your drafts…</p>;
  if (state.status !== 'ready') return <>
    <p role="status">{state.status === 'expired' ? 'Your session could not be verified. Try again or sign out and sign back in.' : 'Your drafts are temporarily unavailable.'}</p>
    <Button onClick={() => { setState({ status: 'loading' }); setAttempt(value => value + 1); }}>Try again</Button>
  </>;

  if (!state.drafts.length) return <p>No drafts yet. <Link href="/labs">Browse the catalog</Link> to start a lab.</p>;

  return <div className="catalog-list">{state.drafts.map(draft => {
    const lab = labs.find(item => item.slug === draft.lab);
    return lab && <article key={lab.slug}>
      <div>
        <h2>{lab.title}</h2>
        <p>Last saved <time dateTime={draft.updated_at}>{savedDate.format(new Date(draft.updated_at))}</time></p>
      </div>
      <LinkButton href={`/labs/${lab.slug}`}>Resume lab</LinkButton>
    </article>;
  })}</div>;
}
