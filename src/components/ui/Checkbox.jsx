import { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { FieldError, FieldHint, describedBy, useFieldIds } from './Field';

export const Checkbox = forwardRef(function Checkbox(
  { id: idProp, label, hint, error, className, disabled, ...rest },
  ref,
) {
  const { id, hintId, errorId } = useFieldIds(idProp);
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-start gap-3">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error, hintId, errorId })}
          className="mt-1 h-5 w-5 shrink-0 rounded border-stone-line accent-teal-700 disabled:cursor-not-allowed"
          {...rest}
        />
        <label htmlFor={id} className={cn('text-body', disabled && 'text-ink-muted')}>
          {label}
        </label>
      </div>
      <div className="ps-8">
        <FieldHint id={hintId}>{hint}</FieldHint>
        <FieldError id={errorId}>{error}</FieldError>
      </div>
    </div>
  );
});
