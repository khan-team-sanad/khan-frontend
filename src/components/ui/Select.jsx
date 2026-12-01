import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import {
  FieldError,
  FieldHint,
  FieldLabel,
  controlClasses,
  describedBy,
  useFieldIds,
} from './Field';

/**
 * Native select (best keyboard and screen-reader support).
 * @param {{ options: { value: string, label: string, disabled?: boolean }[], placeholder?: string } & React.SelectHTMLAttributes<HTMLSelectElement>} props
 */
export const Select = forwardRef(function Select(
  {
    id: idProp,
    label,
    hint,
    error,
    required,
    options,
    placeholder,
    className,
    'aria-describedby': extra,
    ...rest
  },
  ref,
) {
  const { id, hintId, errorId } = useFieldIds(idProp);
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error, hintId, errorId, extra })}
          className={cn(controlClasses(Boolean(error)), 'min-h-11 appearance-none pe-10')}
          {...rest}
        >
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
        />
      </div>
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
});
