import { ClerkProvider } from '@clerk/nextjs';
import { clerkConfigured } from '../auth-config';
import { token } from '@atlaskit/tokens';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import '@excalidraw/excalidraw/index.css';
import './styles.css';

export const metadata: Metadata = {
  title: { default: 'Dev Labs', template: '%s | Dev Labs' },
  description: 'Practice architecture and low-level design in a browser workspace.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const theme = {
    '--lab-focus': token('color.border.focused', '#388bff'),
    '--lab-selected-surface': token('color.background.selected', '#e8f0ff'),
    '--lab-selected-text': token('color.text.selected', '#1c58c0'),
  } as CSSProperties;
  return <html lang="en"><body style={theme}>{clerkConfigured() ? <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" signInFallbackRedirectUrl="/my-labs" signUpFallbackRedirectUrl="/my-labs" afterSignOutUrl="/">{children}</ClerkProvider> : children}</body></html>;
}
