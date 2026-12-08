import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

export type ButtonAppearance = 'default' | 'primary' | 'subtle' | 'warning' | 'danger';

type Shared = {
  appearance?: ButtonAppearance;
  spacing?: 'default' | 'compact';
  iconBefore?: ReactNode;
  iconAfter?: ReactNode;
  isSelected?: boolean;
  shouldFitContainer?: boolean;
  children?: ReactNode;
};

function classes({ appearance = 'default', spacing = 'default', isSelected, shouldFitContainer }: Shared, extra?: string) {
  return ['ui-button', `ui-button-${appearance}`, spacing === 'compact' && 'ui-button-compact',
    isSelected && 'ui-button-selected', shouldFitContainer && 'ui-button-fit', extra].filter(Boolean).join(' ');
}

function Content({ iconBefore, iconAfter, children }: Shared) {
  return <>{iconBefore}{children !== undefined && <span>{children}</span>}{iconAfter}</>;
}

/** Button. Use `LinkButton` when the action navigates. */
export function Button({ appearance, spacing, iconBefore, iconAfter, isSelected, shouldFitContainer, isDisabled, className, children, type = 'button', ...rest }:
  Shared & { isDisabled?: boolean; ref?: Ref<HTMLButtonElement> } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'>) {
  return <button {...rest} type={type} disabled={isDisabled} aria-pressed={isSelected}
    className={classes({ appearance, spacing, isSelected, shouldFitContainer }, className)}>
    <Content iconBefore={iconBefore} iconAfter={iconAfter}>{children}</Content>
  </button>;
}

/** A link styled as a button. Internal links use Next.js client navigation. */
export function LinkButton({ href, className, ...props }: Shared & { href: string; className?: string }) {
  return <Link href={href} className={classes(props, className)}><Content {...props} /></Link>;
}
