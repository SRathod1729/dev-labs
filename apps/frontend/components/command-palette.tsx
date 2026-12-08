'use client';

import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

export type Command = { id: string; label: string; shortcut?: string; run: () => void };

/**
 * Searchable list of commands in a modal dialog. The search field is a WAI-ARIA combobox:
 * arrow keys, Home, and End move the active command, Enter runs it, and Escape closes.
 * Render it only while open; focus returns to the trigger on close.
 */
export function CommandPalette({ label, commands, placeholder = 'Search commands', onClose }: {
  label: string;
  commands: Command[];
  placeholder?: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = commands.filter(command => terms.every(term => command.label.toLowerCase().includes(term)));
  const current = Math.min(active, matches.length - 1);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    list.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  function run(command: Command | undefined) {
    if (!command) return;
    onClose();
    command.run();
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = matches.length - 1;
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: last, PageDown: current + 8, PageUp: current - 8 }[event.key];
    if (next !== undefined && matches.length) {
      event.preventDefault();
      setActive(event.key.startsWith('Page') ? Math.max(0, Math.min(last, next)) : (next + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(matches[current]);
    }
  }

  return <dialog ref={dialog} className="ui-command-palette" aria-label={label}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="ui-field ui-command-palette-search">
      <span className="ui-text-field-before"><Search size={16} aria-hidden /></span>
      <input autoFocus role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={matches.length ? `${id}-${current}` : undefined} aria-label={label}
        placeholder={placeholder} value={query} onKeyDown={onKeyDown}
        onChange={event => { setQuery(event.currentTarget.value); setActive(0); }} />
    </div>
    <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label}>
      {matches.map((command, index) => <li key={command.id} id={`${id}-${index}`} data-index={index} role="option"
        aria-selected={index === current} onPointerMove={() => setActive(index)} onClick={() => run(command)}>
        <span>{command.label}</span>
        {command.shortcut && <kbd>{command.shortcut}</kbd>}
      </li>)}
    </ul>
    {!matches.length && <p className="ui-command-palette-empty">No commands match "{query.trim()}".</p>}
    <p className="ui-command-palette-hint" aria-hidden><kbd>↑↓</kbd> to move <kbd>Enter</kbd> to run <kbd>Esc</kbd> to close</p>
  </dialog>;
}
