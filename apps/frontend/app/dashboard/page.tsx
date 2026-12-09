import { auth, currentUser } from '@clerk/nextjs/server';
import { getCatalog } from '@dev-labs/shared/content';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { clerkConfigured } from '../../auth-config';
import { Heading, LinkButton } from '../../components';
import { labSummaries } from '../my-labs/lab-summary';
import { loadSavedLabs, ResumeLab, type SavedLab } from '../my-labs/saved-labs';
import { getProgress, type LabProgress } from '../server-api';
import { LabHub, type HubLab } from './lab-hub';
import { AuthSetup, SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

const weeks = 18;
const dayKey = (date: Date) => date.toISOString().slice(0, 10);

/** Solved labs out of a total as a ring. */
function ProgressRing({ solved, attempted, total }: { solved: number; attempted: number; total: number }) {
  const circumference = 2 * Math.PI * 42;
  const part = (count: number) => `${(count / Math.max(total, 1)) * circumference} ${circumference}`;
  return <svg className="dash-ring" viewBox="0 0 100 100" role="img" aria-label={`${solved} of ${total} labs solved, ${attempted} attempted`}>
    <circle className="track" cx="50" cy="50" r="42" />
    <circle className="attempted" cx="50" cy="50" r="42" strokeDasharray={part(solved + attempted)} />
    <circle className="solved" cx="50" cy="50" r="42" strokeDasharray={part(solved)} />
    <text x="50" y="49">{solved}</text>
    <text className="sub" x="50" y="64">of {total}</text>
  </svg>;
}

/** Days with a saved draft over the last weeks, one cell per day, from the user's drafts. */
function Activity({ drafts }: { drafts: SavedLab[] }) {
  const saved = new Map<string, number>();
  for (const draft of drafts) saved.set(draft.updatedAt.slice(0, 10), (saved.get(draft.updatedAt.slice(0, 10)) ?? 0) + 1);
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (weeks * 7 - 1) - today.getUTCDay()));
  const days = Array.from({ length: weeks * 7 }, (_, index) => {
    const date = new Date(start.getTime() + index * 86_400_000);
    return { key: dayKey(date), count: saved.get(dayKey(date)) ?? 0, future: date > today };
  });
  const active = days.filter(day => day.count).length;
  return <>
    <div className="dash-heat" role="img" aria-label={`Drafts saved on ${active} days in the last ${weeks} weeks`}>
      {days.map(day => <i key={day.key} className={day.future ? 'future' : `l${Math.min(day.count, 3)}`} title={day.count ? `${day.key}: ${day.count} saved` : day.key} />)}
    </div>
    <p className="dash-note">{active ? `Active on ${active} ${active === 1 ? 'day' : 'days'} in the last ${weeks} weeks` : 'Save a draft to start your activity'}</p>
  </>;
}

export default async function Dashboard() {
  if (!clerkConfigured()) return <><SiteHeader /><main className="auth-page"><AuthSetup /></main></>;
  if (!(await auth()).userId) redirect('/sign-in');
  const { labs, lldLabs, lldModules, plannedLabs, systemLabs } = getCatalog();
  const summaries = labSummaries(labs);
  const [user, drafts, progress] = await Promise.all([currentUser(), loadSavedLabs(summaries), getProgress()]);
  const status: LabProgress = progress ?? {};
  const count = (slugs: string[], state: 'solved' | 'attempted') => slugs.filter(slug => status[slug] === state).length;
  const allSlugs = labs.map(lab => lab.slug);
  const upNext = lldLabs.filter(lab => status[lab.slug] !== 'solved').slice(0, 3);
  const tracks = [
    { title: 'System design', href: '/labs#system-design', slugs: systemLabs.map(lab => lab.slug) },
    ...lldModules.map(module => ({ title: module.title, href: `/labs/lld#${module.id}`, slugs: module.lessons.map(lab => lab.slug) })),
  ];
  const stageOf = new Map(lldModules.flatMap(module => module.lessons.map(lab => [lab.slug, module.title] as const)));
  const hubLabs: HubLab[] = [
    ...systemLabs, ...lldModules.flatMap(module => module.lessons),
  ].map(lab => ({ slug: lab.slug, title: lab.title, track: lab.track, difficulty: lab.difficulty, topics: [...lab.topics], stage: stageOf.get(lab.slug), state: status[lab.slug] }));
  hubLabs.splice(systemLabs.length, 0, ...plannedLabs.filter(lab => lab.track === 'System design')
    .map(lab => ({ slug: `planned-${lab.title}`, title: lab.title, track: lab.track, difficulty: lab.difficulty, topics: [], planned: true })));

  return <>
    <SiteHeader active="dashboard" />
    <main className="home dashboard">
      <header className="page-header">
        <div>
          <span className="ui-eyebrow">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span>
          <Heading size="xlarge" as="h1">{user?.firstName ? `Welcome back, ${user.firstName}` : 'Home'}</Heading>
          <p>Pick up a draft or start a new lab.</p>
        </div>
        <LinkButton href="/labs">Browse problems</LinkButton>
      </header>

      <div className="dash-bento">
        <div className="dash-resume"><ResumeLab labs={summaries} firstLab={labs[0].slug} drafts={drafts} /></div>

        <section className="dash-tile dash-progress" aria-labelledby="progress-heading">
          <h2 id="progress-heading" className="ui-eyebrow">Progress</h2>
          {progress
            ? <div className="dash-progress-body">
              <ProgressRing solved={count(allSlugs, 'solved')} attempted={count(allSlugs, 'attempted')} total={labs.length} />
              <dl>
                <div><dt><i className="solved" />Solved</dt><dd>{count(allSlugs, 'solved')}</dd></div>
                <div><dt><i className="attempted" />Attempted</dt><dd>{count(allSlugs, 'attempted')}</dd></div>
                <div><dt><i />Not started</dt><dd>{labs.length - count(allSlugs, 'solved') - count(allSlugs, 'attempted')}</dd></div>
              </dl>
            </div>
            : <p className="dash-note">Progress is temporarily unavailable.</p>}
        </section>

        <section className="dash-tile dash-activity" aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="ui-eyebrow">Activity</h2>
          {drafts ? <Activity drafts={drafts} /> : <p className="dash-note">Activity is temporarily unavailable.</p>}
        </section>

        <section className="dash-tile dash-next" aria-labelledby="next-heading">
          <h2 id="next-heading" className="ui-eyebrow">Up next on the LLD path</h2>
          {upNext.length
            ? <ol>{upNext.map(lab => <li key={lab.slug}><Link href={`/labs/${lab.slug}`}>
              <span>{lab.title}<small>{lab.topics.slice(0, 2).join(', ')}</small></span><ArrowRight size={16} aria-hidden />
            </Link></li>)}</ol>
            : <p className="dash-note">You have solved every lesson on the path.</p>}
        </section>

        <section className="dash-tile dash-tracks" aria-labelledby="tracks-heading">
          <h2 id="tracks-heading" className="ui-eyebrow">Tracks</h2>
          <ul>{tracks.map(track => {
            const solved = count(track.slugs, 'solved');
            return <li key={track.title}><Link href={track.href}>
              <span className="name">{track.title}</span>
              <span className="bar" aria-hidden><i style={{ width: `${(solved / Math.max(track.slugs.length, 1)) * 100}%` }} /></span>
              <span className="count">{solved}/{track.slugs.length}</span>
            </Link></li>;
          })}</ul>
        </section>
      </div>

      <div className="section-head">
        <Heading size="small" as="h2">All your labs</Heading>
        <span className="section-hint">Press <kbd>Ctrl K</kbd> to jump to any lab</span>
      </div>
      <LabHub labs={hubLabs} drafts={drafts && drafts.map(draft => ({ ...hubLabs.find(lab => lab.slug === draft.lab.slug)!, savedAt: draft.updatedAt }))} />
    </main>
  </>;
}
