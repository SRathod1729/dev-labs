'use client';

import { UserButton, useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { LinkButton } from '../components';
import { BrandLink } from './brand-link';
import { JumpTo, type JumpTarget } from './jump-to';
import { ThemeToggle } from './theme-toggle';

export type NavigationPage = 'dashboard' | 'labs' | 'system' | 'lld' | 'my-labs';

/** Lab counts for the rail, passed down from the server. */
export type LabCounts = { labs: number; system: number; lld: number };

function RailLink({ href, page, active, count, children }: { href: string; page: NavigationPage; active?: NavigationPage; count?: number; children: string }) {
  return <Link href={href} aria-current={active === page ? 'page' : undefined}>
    <span>{children}</span>
    {count !== undefined && <small>{count}</small>}
  </Link>;
}

/** Signed-in navigation: a fixed left rail. Pages with a rail get left padding from `body:has(.app-rail)`. */
function AppRail({ active, counts, targets, accountReady }: { active?: NavigationPage; counts: LabCounts; targets: JumpTarget[]; accountReady: boolean }) {
  return <aside className="app-rail">
    <BrandLink href="/dashboard" />
    <JumpTo targets={targets} />
    <nav aria-label="Main navigation">
      <RailLink href="/dashboard" page="dashboard" active={active}>Home</RailLink>
      <RailLink href="/labs" page="labs" active={active} count={counts.labs}>Problems</RailLink>
      <RailLink href="/my-labs" page="my-labs" active={active}>My labs</RailLink>
    </nav>
    <nav aria-labelledby="rail-tracks">
      <h2 id="rail-tracks">Tracks</h2>
      <RailLink href="/labs#system-design" page="system" active={active} count={counts.system}>System design</RailLink>
      <RailLink href="/labs/lld" page="lld" active={active} count={counts.lld}>Low-level design</RailLink>
    </nav>
    <div className="app-rail-footer">
      {/* The account menu needs Clerk in the browser; hold its place until it loads. */}
      {accountReady ? <UserButton /> : <span className="avatar-placeholder" aria-hidden />}
      <ThemeToggle />
    </div>
  </aside>;
}

/** The slim top bar on public pages: sign in or sign up, or the way into the app when signed in. */
function TopBar({ signedIn, accountReady }: { signedIn: boolean; accountReady: boolean }) {
  return <header className="top-bar">
    <BrandLink />
    <div className="top-bar-actions">
      <ThemeToggle />
      {signedIn ? <>
        <LinkButton appearance="primary" href="/dashboard">Dashboard</LinkButton>
        {accountReady ? <UserButton /> : <span className="avatar-placeholder" aria-hidden />}
      </> : <>
        <LinkButton appearance="subtle" href="/sign-in">Sign in</LinkButton>
        <LinkButton appearance="primary" href="/sign-up">Get started</LinkButton>
      </>}
    </div>
  </header>;
}

export function SiteNavigation({ active, counts, targets = [], signedIn = false, accountReady = true, variant = 'rail' }: {
  active?: NavigationPage;
  counts: LabCounts;
  targets?: JumpTarget[];
  signedIn?: boolean;
  accountReady?: boolean;
  /** "top" keeps the public top bar even when signed in, as on the landing page. */
  variant?: 'rail' | 'top';
}) {
  return signedIn && variant === 'rail'
    ? <AppRail active={active} counts={counts} targets={targets} accountReady={accountReady} />
    : <TopBar signedIn={signedIn} accountReady={accountReady} />;
}

/**
 * Navigation for Clerk-enabled pages. The server already knows whether the user is signed in,
 * so the rail or top bar shows at once; Clerk's browser state takes over once it loads
 * (for example after signing out in another tab).
 */
export function AccountNavigation({ active, counts, targets, signedIn, variant }: { active?: NavigationPage; counts: LabCounts; targets: JumpTarget[]; signedIn: boolean; variant?: 'rail' | 'top' }) {
  const { isLoaded, isSignedIn } = useAuth();
  return <SiteNavigation active={active} counts={counts} targets={targets} signedIn={isLoaded ? Boolean(isSignedIn) : signedIn} accountReady={isLoaded} variant={variant} />;
}
