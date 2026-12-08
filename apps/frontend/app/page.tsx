import { labs, plannedLabs, urlShortener } from '@dev-labs/shared/labs';
import { HomeDiagram } from './home-diagram';
import { LabBrowser } from './lab-browser';
import { SiteHeader } from './site-header';
import { Heading, LinkButton, Lozenge } from '../components';

const order = [urlShortener.title, ...plannedLabs.filter(lab => lab.track === 'System design').map(lab => lab.title)];

const workspace = [
  ['Brief', 'Requirements, scale targets, and the follow-up questions for the exercise stay open beside your work, with a checklist for the final review.'],
  ['Architecture canvas', 'An Excalidraw whiteboard with a component palette. Search for Redis, Postgres, Kafka, or a load balancer and drop it in as an editable node.'],
  ['Interface editor', 'TypeScript starter files for the entities, repositories, and services. Fill in the contracts and download each file when you are done.'],
];

export default function Home() {
  return <>
    <SiteHeader active="home" />
    <div className="home-band">
      <header className="home-band-inner">
        <div className="home-band-text">
          <span className="eyebrow">System design · Low-level design</span>
          <Heading size="xlarge" as="h1">Interview practice labs</Heading>
          <p>Work through a design exercise end to end: diagram the system, write the interfaces, then review your answer.</p>
          <div className="button-row">
            <LinkButton appearance="primary" href={`/labs/${urlShortener.slug}`}>Start a lab</LinkButton>
            <LinkButton className="on-dark" href="/labs">Lab catalog</LinkButton>
          </div>
          <dl className="band-facts">
            <div><dt>{labs.length + plannedLabs.length}</dt><dd>labs planned</dd></div>
            <div><dt>2</dt><dd>tracks</dd></div>
            <div><dt>3</dt><dd>deliverables per lab</dd></div>
          </dl>
        </div>
        <figure className="home-band-figure">
          <HomeDiagram />
          <figcaption>What you'll draw in the first lab</figcaption>
        </figure>
      </header>
    </div>
    <main className="home landing">

      <section className="featured-lab" aria-labelledby="featured-heading">
        <div className="featured-title">
          <div>
            <span className="eyebrow">Start here</span>
            <Heading size="medium" as="h2" id="featured-heading">{urlShortener.title}</Heading>
            <div className="lozenge-row">
              <Lozenge appearance="success">{urlShortener.difficulty}</Lozenge>
              <Lozenge>{urlShortener.track}</Lozenge>
            </div>
          </div>
          <LinkButton appearance="primary" href={`/labs/${urlShortener.slug}`}>Open lab</LinkButton>
        </div>
        <p className="featured-intro">{urlShortener.intro}</p>
        <div className="featured-columns">
          <div><h3>Requirements</h3><ul>{urlShortener.requirements.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div><h3>Scale</h3><ul>{urlShortener.scale.map(item => <li key={item}>{item}</li>)}</ul></div>
          <div><h3>Be ready to explain</h3><ul>{urlShortener.questions.map(item => <li key={item}>{item}</li>)}</ul></div>
        </div>
      </section>

      <div className="landing-body">
        <section aria-labelledby="labs-heading">
          <div className="section-heading">
            <Heading size="small" as="h2" id="labs-heading">All labs</Heading>
            <span className="section-meta">{labs.length} available · {plannedLabs.length} coming soon</span>
          </div>
          <LabBrowser />
        </section>

        <aside className="details-panel">
          <section aria-labelledby="details-heading">
            <Heading size="small" as="h2" id="details-heading">In each lab</Heading>
            <dl>
              <dt>Deliverables</dt><dd>Architecture diagram, TypeScript interfaces, and a self-review checklist.</dd>
              <dt>Saving</dt><dd>Work autosaves. Guest drafts stay in this browser; sign in to keep them on your account.</dd>
              <dt>Export</dt><dd>PNG or Excalidraw file for the diagram, and each TypeScript file on its own.</dd>
            </dl>
          </section>
          <section aria-labelledby="order-heading">
            <Heading size="small" as="h2" id="order-heading">Suggested order</Heading>
            <ol className="order-list">{order.map(title => <li key={title}>{title}</li>)}</ol>
          </section>
        </aside>
      </div>

      <section className="workspace-section" aria-labelledby="workspace-heading">
        <Heading size="medium" as="h2" id="workspace-heading">Inside the workspace</Heading>
        <div className="workspace-columns">
          {workspace.map(([title, text]) => <div key={title}><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </section>
    </main>
  </>;
}
