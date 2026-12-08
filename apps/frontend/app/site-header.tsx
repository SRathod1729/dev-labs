import { clerkConfigured } from '../auth-config';
import { LinkButton } from '../components';
import { AccountNavigation, SiteNavigation, type NavigationPage } from './site-navigation';

export function SiteHeader({ active }: { active?: NavigationPage }) {
  return clerkConfigured() ? <AccountNavigation active={active} /> : <SiteNavigation active={active} />;
}

export function AuthSetup() {
  return <section className="auth-setup">
    <h1>Account setup required</h1>
    <p>Sign-in becomes available once Clerk is configured for this Dev Labs instance. You can try the lab as a guest now.</p>
    <LinkButton appearance="primary" href="/labs">Browse labs</LinkButton>
  </section>;
}
