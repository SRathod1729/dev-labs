import { auth } from '@clerk/nextjs/server';
import { getCatalog } from '@dev-labs/shared/content';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { clerkConfigured } from '../auth-config';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Difficulty, Heading, LinkButton, Lozenge } from '../components';
import { RedirectPreview } from './redirect-preview';
import { SiteHeader } from './site-header';


const deliverables = [
  { title: 'Map the request', description: 'Draw the path from the client to storage. Show where the system caches a result and what happens when it misses.' },
  { title: 'Define the contracts', description: 'Write the TypeScript interfaces that connect your service and repository. Make the inputs, outputs, and failure cases explicit.' },
  { title: 'Defend the choices', description: 'Use the review checklist to explain how your design handles collisions, expiration, and traffic that grows over time.' },
];

export default async function Home() {
  if (clerkConfigured() && (await auth()).userId) redirect('/dashboard');
  const { systemLabs, lldLabs, lldModules, plannedLabs, findLab } = getCatalog();
  // The interactive example on this page is about the URL shortener.
  const urlShortener = findLab('url-shortener') ?? systemLabs[0];
  const labHref = `/labs/${urlShortener.slug}`;
  return <>
    <SiteHeader />
    <main className="practice-home">
      <section className="practice-shell practice-intro" aria-labelledby="home-heading">
        <span className="ui-eyebrow">Design interview practice</span>
        <Heading size="xxlarge" as="h1" id="home-heading">How would you build it?</Heading>
        <p className="practice-summary">Take a system design prompt from a rough sketch to a design you can explain. Work through it with a canvas, a code editor in the language you choose, and a review checklist.</p>
        <div className="practice-actions">
          <LinkButton appearance="primary" href={labHref} iconAfter={<ArrowRight size={16} aria-hidden />}>Start practicing</LinkButton>
          <a className="practice-jump" href="#redirect-preview">Try an example <ArrowDown size={16} aria-hidden /></a>
        </div>
      </section>

      <section className="practice-shell practice-example" id="redirect-preview" aria-labelledby="example-heading">
        <div className="practice-example-frame">
          <div className="practice-example-brief">
            <div>
              <span className="ui-eyebrow">From {urlShortener.title}</span>
              <Heading size="large" as="h2" id="example-heading">Where should a redirect look first?</Heading>
            </div>
            <p>In a link shortener, the same link can be opened many times. Switch between a cache hit and a miss to see when the service needs the database.</p>
          </div>
          <RedirectPreview />
        </div>
      </section>

      <section className="practice-shell practice-deliverables" aria-labelledby="practice-heading">
        <span className="ui-eyebrow">How a lab works</span>
        <Heading size="large" as="h2" id="practice-heading">What you leave with</Heading>
        <ol>
          {deliverables.map(({ title, description }, index) => <li key={title}>
            <span className="practice-step">{String(index + 1).padStart(2, '0')}</span>
            <Heading size="small" as="h3">{title}</Heading>
            <p>{description}</p>
          </li>)}
        </ol>
      </section>

      <section className="practice-shell practice-library" aria-labelledby="library-heading">
        <div className="section-head">
          <Heading size="large" as="h2" id="library-heading">Choose a prompt</Heading>
          <Link href="/labs">All problems</Link>
        </div>
        <div className="row-list">
          {systemLabs.map(lab => <Link className="row" key={lab.slug} href={`/labs/${lab.slug}`}>
            <span className="row-title">{lab.title}<small>{lab.topics.join(', ')}</small></span>
            <span className="row-meta">{lab.track}</span>
            <Difficulty level={lab.difficulty} />
            <span className="row-action">Open <ArrowRight size={16} aria-hidden /></span>
          </Link>)}
          <Link className="row" href="/labs/lld">
            <span className="row-title">Low-level design<small>{lldModules.length} modules, from your first class to machine coding</small></span>
            <span className="row-meta">{lldLabs.length} exercises</span>
            <span />
            <span className="row-action">Browse <ArrowRight size={16} aria-hidden /></span>
          </Link>
          {plannedLabs.slice(0, 3).map(lab => <div className="row row-disabled" key={lab.title}>
            <span className="row-title">{lab.title}<small>{lab.topics.join(', ')}</small></span>
            <span className="row-meta">{lab.track}</span>
            <Difficulty level={lab.difficulty} />
            <Lozenge>Coming soon</Lozenge>
          </div>)}
        </div>
      </section>
    </main>
  </>;
}
