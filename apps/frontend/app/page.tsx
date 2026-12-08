import Link from 'next/link';
import { ArrowRight, CheckSquare, Code2, PencilRuler, Workflow } from 'lucide-react';
import { urlShortener } from '@dev-labs/shared/labs';
import { SiteHeader } from './site-header';

export default function Home() {
  return <>
    <SiteHeader active="home" />
    <main className="home product-home">
      <section className="home-intro home-hero">
        <div>
          <h1>Practice by building.</h1>
          <p>Work through a real design problem. Sketch how the system fits together, then define the interfaces that make it work.</p>
          <Link className="primary" href="/labs">Browse labs <ArrowRight size={17} /></Link>
        </div>
        <div className="home-workflow" aria-label="How a design lab works">
          <div><PencilRuler size={20} /><div><strong>Draw the architecture</strong><p>Map components and request flows.</p></div></div>
          <div><Code2 size={20} /><div><strong>Write the contracts</strong><p>Draft service and storage interfaces.</p></div></div>
          <div><CheckSquare size={20} /><div><strong>Review your design</strong><p>Check how it handles the exercise requirements.</p></div></div>
        </div>
      </section>
      <section className="home-exercise feature-exercise" aria-labelledby="first-lab">
        <div className="track-icon"><Workflow size={25} /></div>
        <div><span className="track-label">System design</span><h2 id="first-lab">{urlShortener.title}</h2><p>{urlShortener.intro}</p></div>
        <Link className="outline-button" href={`/labs/${urlShortener.slug}`}>Start lab <ArrowRight size={16} /></Link>
      </section>
    </main>
  </>;
}
