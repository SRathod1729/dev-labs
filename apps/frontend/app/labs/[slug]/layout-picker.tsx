'use client';

import { Maximize, Minimize, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useRef, type KeyboardEvent, type RefObject } from 'react';
import { Button, Popover } from '../../../components';

export type Layout = 'left' | 'right' | 'top';

export const layouts: { id: Layout; label: string }[] = [
  { id: 'left', label: 'Problem left' },
  { id: 'right', label: 'Problem right' },
  { id: 'top', label: 'Problem on top' },
];

/** A miniature of the lab: the problem panel (teal outline) and the workspace with its toolbar and console. */
function Preview({ layout }: { layout: Layout }) {
  return <span className={`layout-preview layout-preview-${layout}`} aria-hidden>
    <i className="layout-preview-problem" />
    <i className="layout-preview-work"><b /><em /></i>
  </span>;
}

/** Layout choices as a radio group of previews, plus focus mode and full screen. */
export function LayoutPicker({ anchor, layout, problemVisible, fullScreen, onLayout, onToggleProblem, onToggleFullScreen, onClose }: {
  anchor: RefObject<HTMLElement | null>;
  layout: Layout;
  problemVisible: boolean;
  fullScreen: boolean;
  onLayout: (layout: Layout) => void;
  onToggleProblem: () => void;
  onToggleFullScreen: () => void;
  onClose: () => void;
}) {
  const group = useRef<HTMLDivElement>(null);

  // Arrow keys move between layouts and select them, following the WAI-ARIA radio group pattern.
  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = layouts.findIndex(option => option.id === layout);
    const next = layouts[(index + step + layouts.length) % layouts.length];
    onLayout(next.id);
    group.current?.querySelector<HTMLElement>(`[data-layout="${next.id}"]`)?.focus();
  }

  return <Popover label="Layout" anchor={anchor} onClose={onClose}>
    <div className="layout-picker">
      <p className="layout-picker-title" id="layout-picker-title">Layouts</p>
      <div ref={group} className="layout-options" role="radiogroup" aria-labelledby="layout-picker-title" onKeyDown={onKeyDown}>
        {layouts.map(option => {
          const checked = problemVisible && option.id === layout;
          return <button key={option.id} type="button" role="radio" aria-checked={checked} data-layout={option.id}
            tabIndex={option.id === layout ? 0 : -1} data-autofocus={option.id === layout ? true : undefined}
            className="layout-option" onClick={() => onLayout(option.id)}>
            <Preview layout={option.id} />
            <span>{option.label}</span>
          </button>;
        })}
      </div>
      <div className="layout-picker-actions">
        <Button shouldFitContainer isSelected={!problemVisible} onClick={onToggleProblem}
          iconBefore={problemVisible ? <PanelLeftClose size={16} aria-hidden /> : <PanelLeftOpen size={16} aria-hidden />}>
          {problemVisible ? 'Focus mode' : 'Show problem'}
        </Button>
        <Button shouldFitContainer isSelected={fullScreen} onClick={onToggleFullScreen}
          iconBefore={fullScreen ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}>
          {fullScreen ? 'Exit full screen' : 'Full screen'}
        </Button>
      </div>
    </div>
  </Popover>;
}
