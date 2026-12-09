import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Difficulty, Heading, LinkButton } from '../../components';
import { apiGet } from '../server-api';
import type { LabSummary } from './lab-summary';

export type SavedLab = { lab: LabSummary; updatedAt: string };

const savedDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function SavedOn({ date }: { date: string }) {
  return <time dateTime={date}>{savedDate.format(new Date(date))}</time>;
}

/** The signed-in user's drafts, newest first, read on the server. Null when unavailable. */
export async function loadSavedLabs(labs: readonly LabSummary[]): Promise<SavedLab[] | null> {
  const drafts = await apiGet<{ lab: string; updated_at: string }[]>('/my-labs');
  if (!drafts) return null;
  return drafts
    .flatMap(draft => {
      const lab = labs.find(item => item.slug === draft.lab);
      return lab ? [{ lab, updatedAt: draft.updated_at }] : [];
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

const unavailable = <p className="empty-state" role="status">Your drafts are temporarily unavailable. Reload the page to try again.</p>;

/** Every saved draft, newest first, as rows. */
export function SavedLabs({ drafts }: { drafts: SavedLab[] | null }) {
  if (!drafts) return unavailable;
  if (!drafts.length) return <p className="empty-state">No drafts yet. <Link href="/labs">Browse the problems</Link> to start a lab.</p>;
  return <div className="row-list">{drafts.map(({ lab, updatedAt }) => <Link className="row" key={lab.slug} href={`/labs/${lab.slug}`}>
    <span className="row-title">{lab.title}</span>
    <span className="row-meta">{lab.track}</span>
    <span className="row-meta">Saved <SavedOn date={updatedAt} /></span>
    <span className="row-action">Resume <ArrowRight size={16} aria-hidden /></span>
  </Link>)}</div>;
}

/** The most recent draft as a large panel, or the first lab when there are no drafts yet. */
export function ResumeLab({ labs, firstLab, drafts }: { labs: readonly LabSummary[]; firstLab: string; drafts: SavedLab[] | null }) {
  const latest = drafts?.[0];
  const lab = latest?.lab ?? labs.find(item => item.slug === firstLab) ?? labs[0];
  return <section className="resume-panel" aria-labelledby="resume-heading">
    <div className="resume-body">
      <span className="ui-eyebrow">{latest ? <>Continue · saved <SavedOn date={latest.updatedAt} /></> : 'Start here'}</span>
      <Heading size="large" as="h2" id="resume-heading">{lab.title}</Heading>
      <p>{lab.topics.join(', ')}</p>
      <div className="resume-facts">
        <span>{lab.track}</span>
        <Difficulty level={lab.difficulty} />
        {drafts && drafts.length > 1 && <span>{drafts.length - 1} more {drafts.length === 2 ? 'draft' : 'drafts'} in <Link href="/my-labs">My labs</Link></span>}
      </div>
      <LinkButton appearance="primary" href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} aria-hidden />}>{latest ? 'Resume lab' : 'Start lab'}</LinkButton>
    </div>
    <div className="resume-paper" aria-hidden />
  </section>;
}
