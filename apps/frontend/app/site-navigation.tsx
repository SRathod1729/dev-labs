'use client';

import { UserButton, useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { LinkButton } from '../components';
import { BrandLink } from './brand-link';
import { ThemeToggle } from './theme-toggle';

export type NavigationPage = 'dashboard' | 'labs' | 'my-labs';

export function SiteNavigation({ active, signedIn = false, checkingSession = false }: {
  active?: NavigationPage;
  signedIn?: boolean;
  checkingSession?: boolean;
}) {
  return <header className="site-header">
    <div className="site-nav">
      <BrandLink />
      {signedIn ? <nav className="site-destinations" aria-label="Main navigation">
        <Link href="/dashboard" aria-current={active === 'dashboard' ? 'page' : undefined}>Dashboard</Link>
        <Link href="/labs" aria-current={active === 'labs' ? 'page' : undefined}>Lab catalog</Link>
        <Link href="/my-labs" aria-current={active === 'my-labs' ? 'page' : undefined}>My labs</Link>
      </nav> : <span />}
      <div className="account-links">
        <ThemeToggle />
        {checkingSession ? <span role="status">Checking session</span> : signedIn ? <UserButton /> : <>
          <LinkButton appearance="subtle" href="/sign-in">Sign in</LinkButton>
          <LinkButton appearance="primary" href="/sign-up">Create account</LinkButton>
        </>}
      </div>
    </div>
  </header>;
}

export function AccountNavigation({ active }: { active?: NavigationPage }) {
  const { isLoaded, isSignedIn } = useAuth();
  return <SiteNavigation active={active} signedIn={isSignedIn} checkingSession={!isLoaded} />;
}
