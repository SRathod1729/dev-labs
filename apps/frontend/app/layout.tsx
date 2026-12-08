import { ClerkProvider } from '@clerk/nextjs';
import { clerkConfigured } from '../auth-config';
import type { Metadata } from 'next';
import { initializeTheme } from './theme';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './css/tokens.css';
import '../components/components.css';
import '@excalidraw/excalidraw/index.css';
import './css/styles.css';

export const metadata: Metadata = {
  title: { default: 'Dev Labs', template: '%s | Dev Labs' },
  description: 'Practice architecture and low-level design in a browser workspace.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-color-mode="light" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: initializeTheme }} /></head>
    <body>
      {clerkConfigured() ? <ClerkProvider
        appearance={{
          variables: {
            fontFamily: 'var(--dl-font-ui)',
            colorBackground: 'var(--raised)',
            colorForeground: 'var(--ink)',
            colorMutedForeground: 'var(--muted)',
            colorInput: 'var(--raised)',
            colorInputForeground: 'var(--ink)',
            colorPrimary: 'var(--primary)',
            colorPrimaryForeground: 'var(--dl-color-ink-inverse)',
          },
        }}
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/dashboard"
        signUpFallbackRedirectUrl="/dashboard"
        afterSignOutUrl="/"
      >{children}</ClerkProvider> : children}
    </body>
  </html>;
}
