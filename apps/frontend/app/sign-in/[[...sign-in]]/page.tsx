import { SignIn } from '@clerk/nextjs';
import { clerkConfigured } from '../../../auth-config';
import { AuthSetup, SiteHeader } from '../../site-header';

export const dynamic = 'force-dynamic';

export default function SignInPage() {
  return <><SiteHeader /><main className="auth-page">
    {clerkConfigured() ? <SignIn path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" /> : <AuthSetup />}
  </main></>;
}
