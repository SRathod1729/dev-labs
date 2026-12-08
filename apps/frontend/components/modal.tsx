'use client';

import { CircleAlert, TriangleAlert } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Heading } from './heading';

export type ModalWidth = 'small' | 'medium' | 'large' | 'x-large';

/**
 * Atlassian-style modal dialog on a native `<dialog>`: focus stays inside, Escape and
 * the blanket close it, and focus returns to the trigger. Render it only while open.
 * `appearance` adds the ADS warning or danger icon to the title.
 */
export function Modal({ title, appearance, width = 'medium', onClose, actions, children }: {
  title: string;
  appearance?: 'warning' | 'danger';
  width?: ModalWidth;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      trigger?.focus();
    };
  }, []);

  const Icon = appearance === 'danger' ? CircleAlert : TriangleAlert;
  return <dialog ref={ref} aria-labelledby={titleId} className={`ui-modal ui-modal-${width}`}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === ref.current) onClose(); }}>
    <div className="ui-modal-header">
      {appearance && <Icon size={20} className={`ui-modal-icon-${appearance}`} aria-hidden />}
      <Heading size="medium" as="h1" id={titleId}>{title}</Heading>
    </div>
    <div className="ui-modal-body">{children}</div>
    {actions && <div className="ui-modal-footer">{actions}</div>}
  </dialog>;
}
