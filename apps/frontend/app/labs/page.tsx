import { ArrowRight } from 'lucide-react';
import { lldLabs, systemLabs } from '@dev-labs/shared/labs';
import { SiteHeader } from '../site-header';
import { LinkButton, Lozenge } from '../../components';

export default function Catalog() {
  return <><SiteHeader active="labs" /><main className="home catalog">
    <h1>Lab catalog</h1><p>Choose an exercise and work through it at your own pace.</p>
    <section aria-labelledby="system-design">
      <h2 id="system-design">System design</h2>
      <div className="catalog-list">{systemLabs.map(lab => <article key={lab.slug}>
        <div><Lozenge appearance="inprogress">System design</Lozenge><h3>{lab.title}</h3><p>{lab.intro}</p></div>
        <LinkButton href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} />}>Open lab</LinkButton>
      </article>)}</div>
    </section>
    <section aria-labelledby="low-level-design">
      <h2 id="low-level-design">Low-level design</h2>
      <div className="catalog-list"><article>
        <div><h3>LLD practice track</h3><p>{lldLabs.length} TypeScript exercises, from object modeling to machine-coding case studies.</p></div>
        <LinkButton href="/labs/lld" iconAfter={<ArrowRight size={16} aria-hidden />}>Explore LLD labs</LinkButton>
      </article></div>
    </section>
  </main></>;
}
