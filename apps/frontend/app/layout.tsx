import { ClerkProvider } from '@clerk/nextjs';
import { clerkConfigured } from '../auth-config';
import type { Metadata } from 'next';
import '@atlaskit/css-reset/dist/bundle.css';
import './global.css';
import '../components/components.css';
import '@excalidraw/excalidraw/index.css';
import './styles.css';

export const metadata: Metadata = {
  title: { default: 'Dev Labs', template: '%s | Dev Labs' },
  description: 'Practice architecture and low-level design in a browser workspace.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-color-mode="light" data-theme="light:light dark:dark spacing:spacing typography:typography shape:shape"><body>{clerkConfigured() ? <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/my-labs" signUpFallbackRedirectUrl="/my-labs" afterSignOutUrl="/">{children}</ClerkProvider> : children}</body></html>;
}
