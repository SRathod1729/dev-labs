'use client';

import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CommandPalette, type Command } from '../components';

export type JumpTarget = { href: string; label: string };

/** A search button in the rail that opens every lab and page from one place; Ctrl+K or ⌘K opens it anywhere. */
export function JumpTo({ targets }: { targets: JumpTarget[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !document.querySelector('.workspace')) {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const commands: Command[] = targets.map(target => ({ id: target.href, label: target.label, run: () => router.push(target.href) }));
  return <>
    <button ref={trigger} type="button" className="rail-jump" onClick={() => setOpen(true)} aria-haspopup="dialog">
      <Search size={16} aria-hidden /><span>Jump to a lab</span><kbd>Ctrl K</kbd>
    </button>
    {open && <CommandPalette label="Jump to a lab or page" placeholder="Search labs and pages" commands={commands}
      onClose={() => { setOpen(false); trigger.current?.focus(); }} />}
  </>;
}
