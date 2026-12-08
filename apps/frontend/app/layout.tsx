import { ClerkProvider } from '@clerk/nextjs';
import { clerkConfigured } from '../auth-config';
import type { Metadata } from 'next';
import { initializeTheme } from './theme';
import '@atlaskit/css-reset/dist/bundle.css';
import './css/global.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './css/typography.css';
import '../components/components.css';
import '@excalidraw/excalidraw/index.css';
import './css/styles.css';

export const metadata: Metadata = {
  title: { default: 'Dev Labs', template: '%s | Dev Labs' },
  description: 'Practice architecture and low-level design in a browser workspace.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-color-mode="light" data-theme="light:light dark:dark spacing:spacing shape:shape" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: initializeTheme }} /></head>
    <body>
      {clerkConfigured() ? <ClerkProvider
        appearance={{
          variables: {
            fontFamily: 'var(--font-dev-labs)',
            colorBackground: 'var(--raised)',
            colorForeground: 'var(--ink)',
            colorMutedForeground: 'var(--muted)',
            colorInput: 'var(--raised)',
            colorInputForeground: 'var(--ink)',
            colorPrimary: 'var(--brand)',
            colorPrimaryForeground: 'var(--ds-text-inverse)',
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
