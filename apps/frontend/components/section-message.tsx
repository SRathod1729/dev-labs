import { CircleAlert, CircleCheck, Info, Sparkles, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

export type SectionMessageAppearance = 'information' | 'warning' | 'error' | 'success' | 'discovery';
const icons = { information: Info, warning: TriangleAlert, error: CircleAlert, success: CircleCheck, discovery: Sparkles };

/** A block message for page-level context, such as a warning or a setup step. */
export function SectionMessage({ appearance = 'information', title, actions, children }: {
  appearance?: SectionMessageAppearance;
  title?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const Icon = icons[appearance];
  return <section className={`ui-section-message ui-section-message-${appearance}`} role={appearance === 'error' ? 'alert' : undefined}>
    <Icon size={20} aria-hidden className="ui-section-message-icon" />
    <div>
      {title && <h2 className="ui-section-message-title">{title}</h2>}
      {children && <div className="ui-section-message-body">{children}</div>}
      {actions && <div className="ui-section-message-actions">{actions}</div>}
    </div>
  </section>;
}
