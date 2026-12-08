import { SignUp } from '@clerk/nextjs';
import { clerkConfigured } from '../../../auth-config';
import { AuthSetup, SiteHeader } from '../../site-header';

export const dynamic = 'force-dynamic';

export default function SignUpPage() {
  return <><SiteHeader /><main className="auth-page">
    {clerkConfigured() ? <SignUp path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" /> : <AuthSetup />}
  </main></>;
}
