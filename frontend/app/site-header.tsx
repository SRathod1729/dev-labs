import { UserButton } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import { PanelsTopLeft } from 'lucide-react';
import Link from 'next/link';
import { clerkConfigured } from '../auth-config';

export async function SiteHeader({ active }: { active?: 'home' | 'labs' | 'my-labs' }) {
  const user = clerkConfigured() ? (await auth()).userId : null;
  return <header className="site-header">
    <div className="site-nav">
      <Link className="brand" href="/" aria-current={active === 'home' ? 'page' : undefined}><PanelsTopLeft size={20} /> Dev Labs</Link>
      <nav aria-label="Main navigation">
        <Link href="/labs" aria-current={active === 'labs' ? 'page' : undefined}>Lab catalog</Link>
        {user && <Link href="/my-labs" aria-current={active === 'my-labs' ? 'page' : undefined}>My labs</Link>}
      </nav>
      <div className="account-links">
        {user ? <UserButton /> : <><Link href="/sign-in">Sign in</Link><Link className="primary" href="/sign-up">Create account</Link></>}
      </div>
    </div>
  </header>;
}

export function AuthSetup() {
  return <section className="auth-setup">
    <h1>Account setup required</h1>
    <p>Sign-in becomes available once Clerk is configured for this Dev Labs instance. You can try the lab as a guest now.</p>
    <Link className="primary" href="/labs">Browse labs</Link>
  </section>;
}
