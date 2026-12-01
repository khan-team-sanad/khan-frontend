import { useId } from 'react';
import { cn } from '@/utils/cn';
import { FieldError } from './Field';

/**
 * Radio group as a <fieldset>. Each option may carry a description.
 * @param {{
 *   name: string,
 *   legend: string,
 *   value: string | null | undefined,
 *   onChange: (value: string) => void,
 *   options: { value: string, label: string, description?: string, disabled?: boolean }[],
 *   error?: string,
 *   variant?: 'list' | 'cards',
 *   className?: string,
 * }} props
 */
export function RadioGroup({
  name,
  legend,
  value,
  onChange,
  options,
  error,
  variant = 'list',
  className,
}) {
  const groupId = useId().replace(/:/g, '');
  const errorId = `${groupId}-error`;
  return (
    <fieldset
      className={cn('space-y-2', className)}
      aria-describedby={error ? errorId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-2 text-caption text-ink">{legend}</legend>
      <div className={cn(variant === 'cards' ? 'grid gap-3 sm:grid-cols-2' : 'space-y-2')}>
        {options.map((option) => {
          const optionId = `${groupId}-${option.value}`;
          const checked = value === option.value;
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                'flex cursor-pointer items-start gap-3',
                variant === 'cards' &&
                  cn(
                    'rounded-card border bg-white p-4 transition',
                    checked ? 'border-teal-700 ring-1 ring-teal-700' : 'border-stone-line',
                  ),
                option.disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                onChange={() => onChange(option.value)}
                className="mt-1 h-5 w-5 shrink-0 accent-teal-700"
              />
              <span>
                <span className="block text-body font-semibold">{option.label}</span>
                {option.description ? (
                  <span className="block text-caption font-normal text-ink-muted">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}
