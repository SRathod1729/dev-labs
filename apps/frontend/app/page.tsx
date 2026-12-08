import { auth } from '@clerk/nextjs/server';
import { lldLabs, plannedLabs, urlShortener } from '@dev-labs/shared/labs';
import { redirect } from 'next/navigation';
import { clerkConfigured } from '../auth-config';
import { ArrowDown, ArrowRight, ArrowUpRight, Braces, ClipboardCheck, Workflow } from 'lucide-react';
import { Heading, LinkButton, Lozenge } from '../components';
import { RedirectPreview } from './redirect-preview';
import { SiteHeader } from './site-header';

const labHref = `/labs/${urlShortener.slug}`;

const deliverables = [
  { icon: Workflow, title: 'Map the request', description: 'Draw the path from the client to storage. Show where the system caches a result and what happens when it misses.' },
  { icon: Braces, title: 'Define the contracts', description: 'Write the TypeScript interfaces that connect your service and repository. Make the inputs, outputs, and failure cases explicit.' },
  { icon: ClipboardCheck, title: 'Defend the choices', description: 'Use the review checklist to explain how your design handles collisions, expiration, and traffic that grows over time.' },
];

export default async function Home() {
  if (clerkConfigured() && (await auth()).userId) redirect('/dashboard');
  return <>
    <SiteHeader />
    <main className="practice-home">
      <section className="practice-intro" aria-labelledby="home-heading">
        <div className="practice-shell">
          <p className="practice-kicker">Hands-on design interview prep</p>
          <Heading size="xxlarge" as="h1" id="home-heading">How would you build it?</Heading>
          <p className="practice-summary">Take a system design prompt from a rough sketch to a design you can explain. Work through it with a canvas, a TypeScript editor, and a review checklist.</p>
          <div className="practice-actions">
            <LinkButton appearance="primary" href={labHref} iconAfter={<ArrowRight size={16} aria-hidden />}>Start practicing</LinkButton>
            <a className="practice-jump" href="#redirect-preview">Try an example <ArrowDown size={16} aria-hidden /></a>
          </div>
        </div>
      </section>

      <section className="practice-shell practice-example" id="redirect-preview" aria-labelledby="example-heading">
        <div className="practice-example-frame">
          <div className="practice-example-brief">
            <div>
              <p className="practice-kicker">Try a design decision</p>
              <Heading size="large" as="h2" id="example-heading">Where should a redirect look first?</Heading>
            </div>
            <p>In a link shortener, the same link can be opened many times. Switch between a cache hit and a miss to see when the service needs the database.</p>
          </div>
          <RedirectPreview />
        </div>
      </section>

      <section className="practice-shell practice-deliverables" aria-labelledby="practice-heading">
        <Heading size="large" as="h2" id="practice-heading">What you leave with</Heading>
        <ol>
          {deliverables.map(({ icon: Icon, title, description }) => <li key={title}>
            <Icon size={20} aria-hidden />
            <Heading size="small" as="h3">{title}</Heading>
            <p>{description}</p>
          </li>)}
        </ol>
      </section>

      <section className="practice-shell practice-library" aria-labelledby="library-heading">
        <div>
          <Heading size="large" as="h2" id="library-heading">Choose a prompt</Heading>
          <p>Explore system design and low-level design exercises.</p>
        </div>
        <div className="practice-library-content">
          <div className="practice-current-lab">
            <div>
              <Heading size="small" as="h3">{urlShortener.title}</Heading>
              <div className="practice-topics"><Lozenge appearance="success">{urlShortener.difficulty}</Lozenge><span>{urlShortener.topics.join(' / ')}</span></div>
            </div>
            <LinkButton href={labHref} iconAfter={<ArrowUpRight size={16} aria-hidden />}>Open lab</LinkButton>
          </div>
          <p>{lldLabs.length} low-level design exercises are ready to practice. {plannedLabs.length} more prompts are on the roadmap.</p>
          <LinkButton appearance="subtle" href="/labs/lld" iconAfter={<ArrowRight size={16} aria-hidden />}>Explore LLD labs</LinkButton>
          <LinkButton appearance="subtle" href="/labs" iconAfter={<ArrowRight size={16} aria-hidden />}>Browse the lab catalog</LinkButton>
        </div>
      </section>
    </main>
  </>;
}
