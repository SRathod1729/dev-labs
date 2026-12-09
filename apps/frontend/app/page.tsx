import { auth } from '@clerk/nextjs/server';
import { getCatalog } from '@dev-labs/shared/content';
import { languages, type Lab } from '@dev-labs/shared/labs';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { clerkConfigured } from '../auth-config';
import { Difficulty } from '../components';
import { LogoMark } from './brand-link';
import { LandingNav, type Menu } from './landing/landing-nav';
import { SystemMap, type MapNode } from './landing/system-map';

/** Map components and the labs that practice them, by slug. Missing labs are skipped. */
const mapLayout: (Omit<MapNode, 'labs'> & { slugs: string[] })[] = [
  { id: 'client', label: 'Client', sub: 'browser, app', info: 'Where every request starts.', x: 30, y: 205, width: 120, slugs: ['url-shortener', 'rate-limiter'] },
  { id: 'limiter', label: 'Rate limiter', sub: 'per client', badge: 'NEW', info: 'Protect the API before it overloads.', x: 262, y: 205, width: 130, slugs: ['rate-limiter', 'lld-logger-rate-limiter', 'lld-hit-counter'] },
  { id: 'service', label: 'Service', sub: 'your code', info: 'The code you write and run in a sandbox.', x: 470, y: 205, width: 130, slugs: ['url-shortener', 'lld-parking-capacity', 'lld-team-ranking'] },
  { id: 'cache', label: 'Cache', sub: 'redis, LRU', info: 'Serve hot reads without touching the database.', x: 700, y: 90, width: 130, slugs: ['lld-lru-cache', 'url-shortener'] },
  { id: 'objects', label: 'Objects', sub: 'classes, patterns', info: 'Model the domain with classes and design patterns.', x: 700, y: 205, width: 130, slugs: ['lld-strategy', 'lld-observer', 'lld-state'] },
  { id: 'database', label: 'Database', sub: 'postgres', info: 'Durable storage, read on a cache miss.', x: 700, y: 320, width: 130, slugs: ['url-shortener', 'lld-parking-lot'] },
  { id: 'cases', label: 'Case studies', sub: 'machine coding', info: 'Full machine-coding exercises.', x: 900, y: 205, width: 120, slugs: ['lld-parking-lot', 'lld-vending-machine', 'lld-elevator-system'] },
];

const questions = [
  { q: 'Do I need to install anything?', a: 'No. The canvas, editor, and console run in the browser, and your code runs in a sandbox on the server.' },
  { q: 'Where does my code run?', a: 'In a fresh container for every run, with no network, a read-only system, and limits on memory, time, and processes.' },
  { q: 'What are hidden tests?', a: 'Tests that Submit runs and shows only by name, so a pass means the design holds up, not just that it matched the samples.' },
  { q: 'Which languages can I use?', a: 'Seven for low-level design labs: TypeScript, JavaScript, Python, Java, C#, Go, and C++. Five for system design services.' },
  { q: 'Is my work saved?', a: 'Yes. Drafts save to your account as you work, and My labs lets you resume on any device.' },
];

/** A run of the newest service lab, replayed line by line: its sample requests, then the load test and targets. */
function RunConsole({ lab }: { lab: Lab }) {
  const service = lab.service;
  if (!service) return null;
  const samples = service.samples.slice(0, 5);
  return <div className="landing-console" role="img" aria-label={`Example run of ${lab.title}: ${samples.length} sample requests, then a load test at ${service.load.rps} requests a second`}>
    <div className="landing-console-bar">
      <span className="dots" aria-hidden><i /><i /><i /></span>
      <span>{lab.slug} — run</span>
      <span className="live">sandbox</span>
    </div>
    <div className="landing-console-body">
      <p className="cmd"><b>$</b> dev-labs run --lab {lab.slug}</p>
      {samples.map((sample, index) => <p key={sample.name} className="line" style={{ animationDelay: `${0.4 + index * 0.35}s` }}>
        <span className="ok">✓</span><code>{sample.method} {sample.path}</code><span className="status">{sample.expect.status[0]}</span><span className="name">{sample.name}</span>
      </p>)}
      <div className="load" style={{ animationDelay: `${0.6 + samples.length * 0.35}s` }}>
        <p><span>Load test</span><span>{service.load.rps} req/s · {service.load.seconds}s</span></p>
        <div className="meter"><i /></div>
        <p className="targets"><span>p95 under {service.targets.p95Ms} ms</span><span>errors under {Math.round(service.targets.maxErrorRate * 1000) / 10}%</span></p>
      </div>
    </div>
  </div>;
}

/** A small diagram for the canvas tile. */
function MiniDiagram() {
  return <svg className="landing-mini" viewBox="0 0 260 120" aria-hidden>
    <path d="M60 60 H110 M170 60 L200 30 M170 60 L200 90" />
    <rect x="10" y="44" width="50" height="32" rx="6" /><text x="35" y="64">Client</text>
    <rect x="110" y="44" width="60" height="32" rx="6" className="hot" /><text x="140" y="64">API</text>
    <rect x="200" y="14" width="52" height="32" rx="6" /><text x="226" y="34">Cache</text>
    <rect x="200" y="74" width="52" height="32" rx="6" /><text x="226" y="94">DB</text>
  </svg>;
}

export default async function Home() {
  const { labs, systemLabs, lldLabs, lldModules, plannedLabs, findLab } = getCatalog();
  const signedIn = clerkConfigured() && Boolean((await auth()).userId);
  const first = findLab('url-shortener') ?? systemLabs[0];
  const newest = [...systemLabs].reverse().find(lab => lab.service) ?? first;
  const interview = lldModules.find(module => module.id === 'interview-practice');

  const nodes: MapNode[] = mapLayout.map(({ slugs, ...node }) => ({
    ...node,
    labs: slugs.flatMap(slug => {
      const lab = findLab(slug);
      return lab ? [{ slug: lab.slug, title: lab.title, difficulty: lab.difficulty }] : [];
    }),
  })).filter(node => node.labs.length);

  const menus: Menu[] = [
    { label: 'Learn', groups: [
      { title: 'System design', items: systemLabs.map(lab => ({ href: `/labs/${lab.slug}`, title: lab.title, text: lab.topics.join(', '), hot: lab.slug === newest.slug })) },
      { title: 'Low-level design', items: [
        { href: '/labs/lld', title: 'Learning path', text: `${lldModules.length} stages, from diagrams to machine coding` },
        ...lldModules.filter(module => /pattern/i.test(module.title)).slice(0, 2).map(module => ({ href: `/labs/lld#${module.id}`, title: module.title, text: `${module.lessons.length} lessons` })),
      ] },
      { title: 'Interview practice', items: [
        ...(interview ? [{ href: `/labs/lld#${interview.id}`, title: interview.title, text: interview.lessons.slice(0, 3).map(lab => lab.title).join(', ') }] : []),
        { href: '/labs', title: 'All problems', text: `${labs.length} labs with status and filters` },
      ] },
    ] },
    { label: 'Practice', groups: [
      { title: 'Run your code', items: [{ href: '/labs', title: `${languages.length} languages`, text: languages.map(language => language.label).join(', ') }] },
      { title: 'Service labs', items: [{ href: '/labs', title: 'Load tests', text: 'Real HTTP traffic with latency and error targets' }] },
      { title: 'Track progress', items: [{ href: '/my-labs', title: 'My labs', text: 'Resume drafts on any device' }] },
    ] },
  ];

  const marquee = [...systemLabs, ...lldLabs];

  return <div className="landing-page">
    <LandingNav menus={menus} signedIn={signedIn} />

    <main>
      <header className="landing-hero">
        <div className="landing-aurora" aria-hidden />
        <div className="landing-wrap landing-hero-inner">
          <Link className="landing-pill" href={`/labs/${newest.slug}`}><span>New</span>{newest.title} <ArrowRight size={14} aria-hidden /></Link>
          <h1>Don&apos;t just draw the system.<br /><span className="landing-gradient">Ship it and load test it.</span></h1>
          <p className="landing-sub">Sketch the architecture, write the service in your language, and send it real traffic in a sandbox. Hidden tests and load targets tell you if the design holds.</p>
          <div className="landing-actions">
            <Link className="landing-button primary" href={signedIn ? '/dashboard' : '/sign-up'}>{signedIn ? 'Go to dashboard' : 'Start practicing free'} <ArrowRight size={16} aria-hidden /></Link>
            <Link className="landing-button" href="/labs">Browse {labs.length} problems</Link>
          </div>
          <RunConsole lab={newest} />
        </div>
      </header>

      <div className="landing-marquee" aria-label="Labs">
        <div className="landing-marquee-track">
          {[0, 1].map(copy => <ul key={copy} aria-hidden={copy === 1 || undefined}>
            {marquee.map(lab => <li key={lab.slug}><Link href={`/labs/${lab.slug}`} tabIndex={copy ? -1 : undefined}>{lab.title}</Link></li>)}
          </ul>)}
        </div>
      </div>

      <section className="landing-section" aria-labelledby="bento-heading">
        <div className="landing-wrap">
          <div className="landing-head center">
            <span className="landing-label">Everything in one tab</span>
            <h2 id="bento-heading">A whiteboard, an editor, and a test bench</h2>
            <p>Each lab gives you the brief, a canvas, a runnable starter, and checks that grade the result.</p>
          </div>
          <div className="landing-bento">
            <article className="tile wide">
              <span className="landing-label">01 · Sketch</span>
              <h3>Draw the request path</h3>
              <p>An architecture canvas beside every brief. Your diagram saves with your draft.</p>
              <MiniDiagram />
            </article>
            <article className="tile">
              <span className="landing-label">02 · Code</span>
              <h3>{languages.length} languages</h3>
              <ul className="landing-langs">{languages.map(language => <li key={language.id}>{language.label}</li>)}</ul>
            </article>
            <article className="tile">
              <span className="landing-label">03 · Run</span>
              <h3>A fresh sandbox</h3>
              <p>No network, a read-only system, and limits on memory, time, and processes for every run.</p>
            </article>
            <article className="tile">
              <span className="landing-label">04 · Submit</span>
              <h3>Hidden tests</h3>
              <p>Submit adds tests you only see by name, so a pass means the design holds.</p>
            </article>
            <article className="tile">
              <span className="landing-label">05 · Load</span>
              <h3>{newest.service ? `${newest.service.load.rps} req/s` : 'Load tests'}</h3>
              <p>Service labs get real HTTP traffic against latency and error targets.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="map-heading">
        <div className="landing-wrap">
          <div className="landing-head center">
            <span className="landing-label">Explore by component</span>
            <h2 id="map-heading">Every box has labs behind it</h2>
            <p>Pick a component to see the labs that practice it.</p>
          </div>
          <SystemMap nodes={nodes} initial="service" />
        </div>
      </section>

      <section className="landing-section" aria-label="Tracks">
        <div className="landing-wrap landing-tracks">
          <article className="tile" aria-labelledby="track-system">
            <span className="landing-label">{systemLabs.length} running services</span>
            <h2 id="track-system">System design</h2>
            <p>Build the service behind a design problem. It gets real requests, hidden tests, and a load test.</p>
            <ul className="landing-rows">
              {systemLabs.map(lab => <li key={lab.slug}><Link href={`/labs/${lab.slug}`}>{lab.title}</Link><Difficulty level={lab.difficulty} /></li>)}
              {plannedLabs.filter(lab => lab.track === 'System design').map(lab => <li key={lab.title} className="soon"><span>{lab.title}</span><span>Coming soon</span></li>)}
            </ul>
          </article>
          <article className="tile" aria-labelledby="track-lld">
            <span className="landing-label">{lldModules.length} stages · {lldLabs.length} lessons</span>
            <h2 id="track-lld">Low-level design</h2>
            <p>Go from reading diagrams to machine-coding case studies. Model each lesson, then code and run it.</p>
            <ol className="landing-rows stages">{lldModules.map((module, index) => <li key={module.id}>
              <Link href={`/labs/lld#${module.id}`}><i>{String(index + 1).padStart(2, '0')}</i>{module.title}</Link><span>{module.lessons.length}</span>
            </li>)}</ol>
          </article>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="faq-heading">
        <div className="landing-wrap landing-faq-grid">
          <div className="landing-head"><span className="landing-label">FAQ</span><h2 id="faq-heading">Common questions</h2></div>
          <div className="landing-faq">{questions.map(item => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="start-heading">
        <div className="landing-wrap">
          <div className="landing-start">
            <div className="landing-aurora small" aria-hidden />
            <h2 id="start-heading">Your first service is <span className="landing-gradient">one Run away</span></h2>
            <p>Start with {first.title.replace(/^Design an? /, 'a ').toLowerCase()}. Your draft saves as you go.</p>
            <div className="landing-actions">
              <Link className="landing-button primary" href={`/labs/${first.slug}`}>Open the lab <ArrowRight size={16} aria-hidden /></Link>
              <Link className="landing-button" href="/labs/lld">See the LLD path</Link>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer className="landing-footer">
      <div className="landing-wrap landing-footer-grid">
        <div>
          <Link className="landing-brand" href="/"><LogoMark size={24} /><span>Dev Labs</span></Link>
          <p>Hands-on system design and low-level design labs.</p>
        </div>
        <nav aria-label="Labs"><h2>Labs</h2><Link href="/labs">All problems</Link><Link href="/labs#system-design">System design</Link><Link href="/labs/lld">Learning path</Link></nav>
        <nav aria-label="Account"><h2>Account</h2><Link href={signedIn ? '/dashboard' : '/sign-in'}>{signedIn ? 'Dashboard' : 'Sign in'}</Link><Link href="/my-labs">My labs</Link></nav>
        <nav aria-label="Tracks"><h2>Tracks</h2><span>{systemLabs.length} system design labs</span><span>{lldLabs.length} low-level design lessons</span></nav>
      </div>
    </footer>
  </div>;
}
