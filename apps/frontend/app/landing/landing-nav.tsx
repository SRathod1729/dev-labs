'use client';

import { ChevronDown, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LogoMark } from '../brand-link';
import { ThemeToggle } from '../theme-toggle';

export type MenuItem = { href: string; title: string; text: string; hot?: boolean };
export type Menu = { label: string; groups: { title: string; items: MenuItem[] }[] };

/**
 * The landing page's navigation: full-width menus that open on click, close on Escape or a
 * click outside, and return focus to their button. Signed-in visitors get a Dashboard button.
 */
export function LandingNav({ menus, signedIn }: { menus: Menu[]; signedIn: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open === null) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return;
        nav.current?.querySelectorAll<HTMLButtonElement>('.landing-menu-button')[open]?.focus();
      } else if (nav.current?.contains(event.target as Node)) {
        return;
      }
      setOpen(null);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  return <nav className="landing-nav" ref={nav} aria-label="Main navigation">
    <div className="landing-wrap landing-nav-row">
      <Link className="landing-brand" href="/" aria-label="Dev Labs home"><LogoMark size={26} /><span>Dev Labs</span></Link>
      <div className="landing-menus">
        {menus.map((menu, index) => <div key={menu.label} className={open === index ? 'open' : undefined}>
          <button type="button" className="landing-menu-button" aria-expanded={open === index} aria-controls={`landing-menu-${index}`}
            onClick={() => setOpen(current => current === index ? null : index)}>
            {menu.label} <ChevronDown size={16} aria-hidden />
          </button>
          <div className="landing-mega" id={`landing-menu-${index}`} hidden={open !== index}>
            <div className="landing-wrap landing-mega-grid">{menu.groups.map(group => <div key={group.title}>
              <h2>{group.title}</h2>
              {group.items.map(item => <Link key={item.title} href={item.href} className={item.hot ? 'hot' : undefined} onClick={() => setOpen(null)}>
                <b>{item.title}</b><small>{item.text}</small>
              </Link>)}
            </div>)}</div>
          </div>
        </div>)}
        <Link className="landing-menu-button" href="/labs">Problems</Link>
      </div>
      <Link className="landing-search" href="/labs"><Search size={16} aria-hidden /><span>Search problems</span></Link>
      <ThemeToggle />
      {signedIn
        ? <Link className="landing-button white" href="/dashboard">Dashboard</Link>
        : <Link className="landing-button white" href="/sign-in">Sign in</Link>}
    </div>
  </nav>;
}
