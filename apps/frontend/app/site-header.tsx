import { auth } from '@clerk/nextjs/server';
import { getCatalog } from '@dev-labs/shared/content';
import { clerkConfigured } from '../auth-config';
import { LinkButton } from '../components';
import type { JumpTarget } from './jump-to';
import { AccountNavigation, SiteNavigation, type NavigationPage } from './site-navigation';

/** Rail for signed-in app pages; the top bar on public pages (`variant="top"`) and when signed out. */
export async function SiteHeader({ active, variant }: { active?: NavigationPage; variant?: 'rail' | 'top' }) {
  const { labs, systemLabs, lldLabs } = getCatalog();
  const counts = { labs: labs.length, system: systemLabs.length, lld: lldLabs.length };
  const targets: JumpTarget[] = [
    { href: '/dashboard', label: 'Home' }, { href: '/labs', label: 'All problems' }, { href: '/labs/lld', label: 'Low-level design path' }, { href: '/my-labs', label: 'My labs' },
    ...labs.map(lab => ({ href: `/labs/${lab.slug}`, label: `${lab.title} · ${lab.track}` })),
  ];
  if (!clerkConfigured()) return <SiteNavigation active={active} counts={counts} targets={targets} variant={variant} />;
  // Decided on the server so the navigation renders without waiting for Clerk in the browser.
  const signedIn = Boolean((await auth()).userId);
  return <AccountNavigation active={active} counts={counts} targets={targets} signedIn={signedIn} variant={variant} />;
}

export function AuthSetup() {
  return <section className="auth-setup">
    <h1>Account setup required</h1>
    <p>Sign-in becomes available once Clerk is configured for this Dev Labs instance. You can try the lab as a guest now.</p>
    <LinkButton appearance="primary" href="/labs">Browse labs</LinkButton>
  </section>;
}
