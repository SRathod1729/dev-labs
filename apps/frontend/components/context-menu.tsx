'use client';

import { Check } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export type ContextMenuItem =
  | { label: string; shortcut?: string; icon?: ReactNode; isChecked?: boolean; isDisabled?: boolean; onSelect: () => void }
  | 'separator';

/**
 * Menu opened at a point, such as a right-click or below a button. Items with `isChecked`
 * act as one radio group (`menuitemradio`). Follows the WAI-ARIA menu pattern:
 * arrow keys, Home, and End move between items; Enter or Space selects; Escape, Tab,
 * or a click outside closes it. Render it only while open.
 */
export function ContextMenu({ label, x, y, items, onClose }: {
  label: string;
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });

  // Keep the menu inside the viewport.
  useLayoutEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const { width, height } = menu.getBoundingClientRect();
    setPosition({
      left: Math.max(8, Math.min(x, window.innerWidth - width - 8)),
      top: Math.max(8, Math.min(y, window.innerHeight - height - 8)),
    });
  }, [x, y]);

  useEffect(() => {
    enabledItems()[0]?.focus();
    const close = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', close, true);
    window.addEventListener('blur', onClose);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      window.removeEventListener('blur', onClose);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  function enabledItems() {
    return [...ref.current?.querySelectorAll<HTMLButtonElement>('[role^=menuitem]:not(:disabled)') ?? []];
  }

  function onKeyDown(event: KeyboardEvent) {
    const options = enabledItems();
    const current = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: options.length - 1 }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      options[(next + options.length) % options.length]?.focus();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      onClose();
    }
  }

  return <div ref={ref} className="ui-context-menu" role="menu" aria-label={label} style={position} onKeyDown={onKeyDown}
    onContextMenu={event => event.preventDefault()}>
    {items.map((item, index) => item === 'separator'
      ? <div key={index} className="ui-context-menu-separator" role="separator" />
      : <button key={item.label} type="button" tabIndex={-1} disabled={item.isDisabled}
        role={item.isChecked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={item.isChecked}
        onClick={() => { onClose(); item.onSelect(); }}>
        {item.icon && <span className="ui-context-menu-icon" aria-hidden>{item.icon}</span>}
        <span className="ui-context-menu-label">{item.label}</span>
        {item.isChecked && <Check className="ui-context-menu-check" size={16} aria-hidden />}
        {item.shortcut && <kbd>{item.shortcut}</kbd>}
      </button>)}
  </div>;
}
