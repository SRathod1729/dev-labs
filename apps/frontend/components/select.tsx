import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';

export type SelectOption = { label: string; value: string };

/** Native select styled as an Atlassian field. A null `value` shows the placeholder. */
export function Select({ options, value, onChange, placeholder, isCompact, className, ...select }: {
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  isCompact?: boolean;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>) {
  return <span className={['ui-field', 'ui-select', isCompact && 'ui-field-compact', className].filter(Boolean).join(' ')}>
    <select {...select} value={value ?? ''} onChange={event => onChange(event.currentTarget.value || null)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    <ChevronDown size={16} aria-hidden />
  </span>;
}
