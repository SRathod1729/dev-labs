'use client';

import { UserButton, useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { LinkButton } from '../components';
import { BrandLink } from './brand-link';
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
function AppRail({ active, counts }: { active?: NavigationPage; counts: LabCounts }) {
  return <aside className="app-rail">
    <BrandLink />
    <nav aria-label="Main navigation">
      <RailLink href="/dashboard" page="dashboard" active={active}>Home</RailLink>
      <RailLink href="/labs" page="labs" active={active} count={counts.labs}>Lab catalog</RailLink>
      <RailLink href="/my-labs" page="my-labs" active={active}>My labs</RailLink>
    </nav>
    <nav aria-labelledby="rail-tracks">
      <h2 id="rail-tracks">Tracks</h2>
      <RailLink href="/labs#system-design" page="system" active={active} count={counts.system}>System design</RailLink>
      <RailLink href="/labs/lld" page="lld" active={active} count={counts.lld}>Low-level design</RailLink>
    </nav>
    <div className="app-rail-footer">
      <UserButton />
      <ThemeToggle />
    </div>
  </aside>;
}

/** Signed-out navigation: a slim top bar. */
function TopBar({ checkingSession }: { checkingSession: boolean }) {
  return <header className="top-bar">
    <BrandLink />
    <div className="top-bar-actions">
      <ThemeToggle />
      {checkingSession ? <span role="status" className="top-bar-status">Checking session</span> : <>
        <LinkButton appearance="subtle" href="/sign-in">Sign in</LinkButton>
        <LinkButton appearance="primary" href="/sign-up">Get started</LinkButton>
      </>}
    </div>
  </header>;
}

export function SiteNavigation({ active, counts, signedIn = false, checkingSession = false }: {
  active?: NavigationPage;
  counts: LabCounts;
  signedIn?: boolean;
  checkingSession?: boolean;
}) {
  return signedIn ? <AppRail active={active} counts={counts} /> : <TopBar checkingSession={checkingSession} />;
}

export function AccountNavigation({ active, counts }: { active?: NavigationPage; counts: LabCounts }) {
  const { isLoaded, isSignedIn } = useAuth();
  return <SiteNavigation active={active} counts={counts} signedIn={isSignedIn} checkingSession={!isLoaded} />;
}
