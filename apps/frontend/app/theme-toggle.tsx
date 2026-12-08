'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Button } from '../components';
import { themeStorageKey } from './theme';

function currentTheme() {
  return document.documentElement.dataset.colorMode === 'dark' ? 'dark' : 'light';
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-mode'] });
  return () => observer.disconnect();
}

export function useTheme() {
  return useSyncExternalStore(subscribe, currentTheme, (): 'light' => 'light');
}

export function ThemeToggle() {
  const dark = useTheme() === 'dark';
  const Icon = dark ? Sun : Moon;

  function toggle() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.colorMode = next;
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      // The current page still changes theme when storage is unavailable.
    }
  }

  return <Button
    appearance="subtle"
    className="theme-toggle"
    aria-label="Dark mode"
    isSelected={dark}
    title={dark ? 'Use light theme' : 'Use dark theme'}
    iconBefore={<Icon size={16} aria-hidden />}
    onClick={toggle}
  />;
}
