import type { InputHTMLAttributes, ReactNode } from 'react';

/** Single-line text input. `elemBeforeInput` places an icon inside the field, before the text. */
export function TextField({ isCompact, isInvalid, elemBeforeInput, className, ...input }: {
  isCompact?: boolean;
  isInvalid?: boolean;
  elemBeforeInput?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  return <span className={['ui-field', 'ui-text-field', isCompact && 'ui-field-compact', isInvalid && 'ui-field-invalid', className].filter(Boolean).join(' ')}>
    {elemBeforeInput && <span className="ui-text-field-before">{elemBeforeInput}</span>}
    <input {...input} aria-invalid={isInvalid || undefined} />
  </span>;
}
