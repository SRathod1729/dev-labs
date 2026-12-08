'use client';

import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

export function PaneDivider({ orientation, reverse = false, label, controls, value, min, max, initial, onResize }: {
  orientation: 'vertical' | 'horizontal';
  /** Set when the controlled pane is after the divider (right of it) or above a horizontal divider. */
  reverse?: boolean;
  label: string;
  controls: string;
  value: number;
  min: number;
  max: number;
  initial: number;
  onResize: (value: number) => void;
}) {
  const drag = useRef<{ pointerId: number; start: number; value: number; span: number } | null>(null);
  const vertical = orientation === 'vertical';

  function resize(next: number) {
    onResize(Math.round(Math.min(max, Math.max(min, next))));
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current) return;
    const divider = event.currentTarget;
    const bounds = divider.parentElement?.getBoundingClientRect();
    const span = vertical ? bounds?.width : bounds?.height;
    if (!span) return;
    event.preventDefault();
    divider.focus();
    divider.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, start: vertical ? event.clientX : event.clientY, value, span };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const delta = (vertical ? event.clientX - current.start : current.start - event.clientY) * (reverse ? -1 : 1);
    resize(current.value + delta / current.span * 100);
  }

  function resizeWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = reverse ? -2 : 2;
    if (event.key === (vertical ? 'ArrowLeft' : 'ArrowDown')) resize(value - step);
    else if (event.key === (vertical ? 'ArrowRight' : 'ArrowUp')) resize(value + step);
    else if (event.key === 'Home') resize(min);
    else if (event.key === 'End') resize(max);
    else return;
    event.preventDefault();
  }

  return <div
    className="ui-pane-divider"
    role="separator"
    tabIndex={0}
    aria-orientation={orientation}
    aria-label={label}
    aria-controls={controls}
    aria-valuenow={value}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuetext={`${value}%`}
    onPointerDown={startDrag}
    onPointerMove={moveDrag}
    onLostPointerCapture={() => { drag.current = null; }}
    onKeyDown={resizeWithKeys}
    onDoubleClick={() => resize(initial)}
  />;
}
