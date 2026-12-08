import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { labs } from '@dev-labs/shared/labs';
import { SiteHeader } from '../site-header';

export default function Catalog() {
  return <><SiteHeader active="labs" /><main className="home catalog">
    <h1>Lab catalog</h1><p>Choose an exercise and work through it at your own pace.</p>
    <section aria-labelledby="system-design">
      <h2 id="system-design">System design</h2>
      <div className="catalog-list">{labs.map(lab => <article key={lab.slug}>
        <div><h3>{lab.title}</h3><p>{lab.intro}</p></div>
        <Link className="outline-button" href={`/labs/${lab.slug}`}>Open lab <ArrowRight size={16} /></Link>
      </article>)}</div>
    </section>
  </main></>;
}
