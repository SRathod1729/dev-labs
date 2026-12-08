'use client';

import { useAuth } from '@clerk/nextjs';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, Difficulty, Heading, LinkButton } from '../../components';
import type { LabSummary } from './lab-summary';

type Draft = { lab: string; updated_at: string };
type SavedLab = { lab: LabSummary; updatedAt: string };
type DraftState =
  | { status: 'loading' | 'expired' | 'error' }
  | { status: 'ready'; drafts: SavedLab[] };

const savedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function SavedOn({ date }: { date: string }) {
  return <time dateTime={date}>{savedDate.format(new Date(date))}</time>;
}

function useDrafts(getToken: () => Promise<string | null>, labs: readonly LabSummary[]) {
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
        const drafts: Draft[] = await response.json();
        update({
          status: 'ready',
          drafts: drafts
            .flatMap(draft => {
              const lab = labs.find(item => item.slug === draft.lab);
              return lab ? [{ lab, updatedAt: draft.updated_at }] : [];
            })
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        });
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
  }, [attempt, getToken, labs]);

  const retry = () => { setState({ status: 'loading' }); setAttempt(value => value + 1); };
  return { state, retry };
}

/** Loads the signed-in user's drafts and hands them to `children`; covers loading and error states. */
function WithDrafts({ labs, children }: { labs: readonly LabSummary[]; children: (drafts: SavedLab[]) => ReactNode }) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  if (!isLoaded) return <p className="empty-state" role="status">Checking your session…</p>;
  if (!isSignedIn) return <LinkButton appearance="primary" href="/sign-in">Sign in to see your labs</LinkButton>;
  return <DraftLoader key={userId} getToken={getToken} labs={labs}>{children}</DraftLoader>;
}

function DraftLoader({ getToken, labs, children }: { getToken: () => Promise<string | null>; labs: readonly LabSummary[]; children: (drafts: SavedLab[]) => ReactNode }) {
  const { state, retry } = useDrafts(getToken, labs);
  if (state.status === 'loading') return <p className="empty-state" role="status">Loading your drafts…</p>;
  if (state.status !== 'ready') return <div className="empty-state">
    <p role="status">{state.status === 'expired' ? 'Your session could not be verified. Try again or sign out and sign back in.' : 'Your drafts are temporarily unavailable.'}</p>
    <Button onClick={retry}>Try again</Button>
  </div>;
  return children(state.drafts);
}

/** Every saved draft, newest first, as rows. */
export function SavedLabs({ labs }: { labs: readonly LabSummary[] }) {
  return <WithDrafts labs={labs}>{drafts => drafts.length
    ? <div className="row-list">{drafts.map(({ lab, updatedAt }) => <Link className="row" key={lab.slug} href={`/labs/${lab.slug}`}>
      <span className="row-title">{lab.title}</span>
      <span className="row-meta">{lab.track}</span>
      <span className="row-meta">Saved <SavedOn date={updatedAt} /></span>
      <span className="row-action">Resume <ArrowRight size={16} aria-hidden /></span>
    </Link>)}</div>
    : <p className="empty-state">No drafts yet. <Link href="/labs">Browse the catalog</Link> to start a lab.</p>}
  </WithDrafts>;
}

/** The most recent draft as a large panel, or the first lab when there are no drafts yet. */
export function ResumeLab({ labs, firstLab }: { labs: readonly LabSummary[]; firstLab: string }) {
  return <WithDrafts labs={labs}>{drafts => {
    const latest = drafts[0];
    const lab = latest?.lab ?? labs.find(item => item.slug === firstLab) ?? labs[0];
    return <section className="resume-panel" aria-labelledby="resume-heading">
      <div className="resume-body">
        <span className="ui-eyebrow">{latest ? <>Continue · saved <SavedOn date={latest.updatedAt} /></> : 'Start here'}</span>
        <Heading size="large" as="h2" id="resume-heading">{lab.title}</Heading>
        <p>{lab.topics.join(', ')}</p>
        <div className="resume-facts">
          <span>{lab.track}</span>
          <Difficulty level={lab.difficulty} />
          {drafts.length > 1 && <span>{drafts.length - 1} more {drafts.length === 2 ? 'draft' : 'drafts'} in <Link href="/my-labs">My labs</Link></span>}
        </div>
        <LinkButton appearance="primary" href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>{latest ? 'Resume lab' : 'Start lab'}</LinkButton>
      </div>
      <div className="resume-paper" aria-hidden />
    </section>;
  }}</WithDrafts>;
}
