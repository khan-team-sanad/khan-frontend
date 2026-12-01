import { useId } from 'react';
import { cn } from '@/utils/cn';

/**
 * Shared label / hint / error wiring for form controls (§5.6): every control gets a
 * <label>, and hint and error are linked through aria-describedby.
 */
export function useFieldIds(idProp) {
  const generated = useId();
  const id = idProp ?? `f${generated.replace(/:/g, '')}`;
  return { id, hintId: `${id}-hint`, errorId: `${id}-error` };
}

export function describedBy({ hint, error, hintId, errorId, extra }) {
  return (
    [extra, hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  );
}

export function FieldLabel({ htmlFor, required, children, className }) {
  return (
    <label htmlFor={htmlFor} className={cn('block text-caption text-ink', className)}>
      {children}
      {required ? (
        <span className="ms-1 text-status-danger" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

export function FieldHint({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="text-caption font-normal text-ink-muted">
      {children}
    </p>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="text-caption text-status-danger" role="alert">
      {children}
    </p>
  );
}

export const controlClasses = (invalid) =>
  cn(
    'block w-full rounded-control border bg-white px-3 text-body text-ink placeholder:text-ink-muted',
    'disabled:cursor-not-allowed disabled:bg-stone disabled:text-ink-muted',
    'read-only:bg-stone',
    invalid ? 'border-status-danger' : 'border-stone-line',
  );
