import { forwardRef } from 'react';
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
 * Text input with label, hint and error (§5.6).
 * `dir="ltr"` is useful for phone numbers, codes and URLs.
 */
export const Input = forwardRef(function Input(
  {
    id: idProp,
    label,
    hint,
    error,
    required,
    className,
    inputClassName,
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
      <input
        ref={ref}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy({ hint, error, hintId, errorId, extra })}
        className={cn(controlClasses(Boolean(error)), 'min-h-11', inputClassName)}
        {...rest}
      />
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
});
