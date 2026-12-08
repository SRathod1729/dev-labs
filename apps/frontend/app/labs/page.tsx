import { ArrowRight } from 'lucide-react';
import { labs } from '@dev-labs/shared/labs';
import { SiteHeader } from '../site-header';
import { LinkButton, Lozenge } from '../../components';

export default function Catalog() {
  return <><SiteHeader active="labs" /><main className="home catalog">
    <h1>Lab catalog</h1><p>Choose an exercise and work through it at your own pace.</p>
    <section aria-labelledby="system-design">
      <h2 id="system-design">System design</h2>
      <div className="catalog-list">{labs.map(lab => <article key={lab.slug}>
        <div><Lozenge appearance="inprogress">System design</Lozenge><h3>{lab.title}</h3><p>{lab.intro}</p></div>
        <LinkButton href={`/labs/${lab.slug}`} iconAfter={<ArrowRight size={16} />}>Open lab</LinkButton>
      </article>)}</div>
    </section>
  </main></>;
}
