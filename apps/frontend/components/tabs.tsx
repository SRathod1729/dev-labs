'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

/**
 * Tabs that switch one panel. `children` is the content for the selected tab.
 * Arrow keys, Home, and End move between tabs, following the WAI-ARIA tabs pattern.
 */
export function Tabs({ id, tabs, selected, onChange, children }: {
  id: string;
  tabs: string[];
  selected: number;
  onChange: (index: number) => void;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  function move(event: KeyboardEvent) {
    const last = tabs.length - 1;
    const keys: Record<string, number> = { ArrowRight: selected === last ? 0 : selected + 1, ArrowLeft: selected === 0 ? last : selected - 1, Home: 0, End: last };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(next);
    list.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
  }
  return <div className="ui-tabs">
    <div className="ui-tab-list" role="tablist" ref={list} onKeyDown={move}>
      {tabs.map((label, index) => <button key={label} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel`}
        aria-selected={index === selected} tabIndex={index === selected ? 0 : -1} onClick={() => onChange(index)}>{label}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${selected}`} className="ui-tab-panel">{children}</div>
  </div>;
}
