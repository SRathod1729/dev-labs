import Link from 'next/link';
import { ArrowRight, PanelsTopLeft, PencilRuler, Code2 } from 'lucide-react';
import { urlShortener } from '../../shared/labs';

export default function Home() {
  return <>
    <header className="home-bar"><Link className="brand" href="/"><PanelsTopLeft size={20} /> Dev Labs</Link></header>
    <main className="home">
      <section className="home-intro">
        <h1>Practice system design</h1>
        <p>Sketch the architecture, then work through the interfaces and types that make it concrete.</p>
        <Link className="primary" href={`/labs/${urlShortener.slug}`}>Start URL Shortener Lab <ArrowRight size={17} /></Link>
      </section>
      <section className="home-exercise">
        <div><h2>{urlShortener.title}</h2><p>{urlShortener.intro}</p></div>
        <div className="home-tools">
          <div><PencilRuler size={19} /><div><strong>HLD canvas</strong><p>Draw services, storage, and request flows.</p></div></div>
          <div><Code2 size={19} /><div><strong>LLD editor</strong><p>Define your contracts in TypeScript.</p></div></div>
        </div>
      </section>
    </main>
  </>;
}
