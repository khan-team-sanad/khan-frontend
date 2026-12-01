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

export const Textarea = forwardRef(function Textarea(
  {
    id: idProp,
    label,
    hint,
    error,
    required,
    rows = 3,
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
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy({ hint, error, hintId, errorId, extra })}
        className={cn(controlClasses(Boolean(error)), 'py-2')}
        {...rest}
      />
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
});
