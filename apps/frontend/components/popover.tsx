'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/**
 * Panel anchored below a trigger button. Escape or a click outside closes it and returns
 * focus to the trigger. Focus moves to the first `[data-autofocus]` element, or the first
 * focusable one. Render it only while open.
 */
export function Popover({ label, anchor, align = 'end', onClose, children }: {
  label: string;
  anchor: RefObject<HTMLElement | null>;
  align?: 'start' | 'end';
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const trigger = anchor.current?.getBoundingClientRect();
    const panel = ref.current?.getBoundingClientRect();
    if (!trigger || !panel) return;
    const left = align === 'end' ? trigger.right - panel.width : trigger.left;
    setPosition({
      left: Math.max(8, Math.min(left, window.innerWidth - panel.width - 8)),
      top: Math.min(trigger.bottom + 6, window.innerHeight - panel.height - 8),
    });
  }, [anchor, align]);

  useEffect(() => {
    const panel = ref.current;
    panel?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
      ?? panel?.querySelector<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')?.focus();
    const close = () => { onClose(); anchor.current?.focus(); };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel?.contains(target) && !anchor.current?.contains(target)) onClose();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onClose);
    };
  }, [anchor, onClose]);

  return <div ref={ref} className="ui-popover" role="dialog" aria-label={label}
    style={position ?? { visibility: 'hidden', left: 0, top: 0 }}>
    {children}
  </div>;
}
