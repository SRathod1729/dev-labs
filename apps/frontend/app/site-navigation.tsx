'use client';

import { UserButton, useAuth } from '@clerk/nextjs';
import { labs, lldLabs, systemLabs } from '@dev-labs/shared/labs';
import Link from 'next/link';
import { LinkButton } from '../components';
import { BrandLink } from './brand-link';
import { ThemeToggle } from './theme-toggle';

export type NavigationPage = 'dashboard' | 'labs' | 'system' | 'lld' | 'my-labs';

function RailLink({ href, page, active, count, children }: { href: string; page: NavigationPage; active?: NavigationPage; count?: number; children: string }) {
  return <Link href={href} aria-current={active === page ? 'page' : undefined}>
    <span>{children}</span>
    {count !== undefined && <small>{count}</small>}
  </Link>;
}

/** Signed-in navigation: a fixed left rail. Pages with a rail get left padding from `body:has(.app-rail)`. */
function AppRail({ active }: { active?: NavigationPage }) {
  return <aside className="app-rail">
    <BrandLink />
    <nav aria-label="Main navigation">
      <RailLink href="/dashboard" page="dashboard" active={active}>Home</RailLink>
      <RailLink href="/labs" page="labs" active={active} count={labs.length}>Lab catalog</RailLink>
      <RailLink href="/my-labs" page="my-labs" active={active}>My labs</RailLink>
    </nav>
    <nav aria-labelledby="rail-tracks">
      <h2 id="rail-tracks">Tracks</h2>
      <RailLink href="/labs#system-design" page="system" active={active} count={systemLabs.length}>System design</RailLink>
      <RailLink href="/labs/lld" page="lld" active={active} count={lldLabs.length}>Low-level design</RailLink>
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

export function SiteNavigation({ active, signedIn = false, checkingSession = false }: {
  active?: NavigationPage;
  signedIn?: boolean;
  checkingSession?: boolean;
}) {
  return signedIn ? <AppRail active={active} /> : <TopBar checkingSession={checkingSession} />;
}

export function AccountNavigation({ active }: { active?: NavigationPage }) {
  const { isLoaded, isSignedIn } = useAuth();
  return <SiteNavigation active={active} signedIn={isSignedIn} checkingSession={!isLoaded} />;
}
