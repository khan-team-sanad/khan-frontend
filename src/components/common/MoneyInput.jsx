import { forwardRef, useEffect, useState } from 'react';
import { appConfig } from '@/config/appConfig';
import { cn } from '@/utils/cn';
import { toWesternDigits } from '@/utils/contactLinks';
import { formatNumber } from '@/utils/formatPrice';
import { validateMoney } from '@/schemas/forms/money';
import {
  FieldError,
  FieldHint,
  FieldLabel,
  controlClasses,
  describedBy,
  useFieldIds,
} from '@/components/ui/Field';

function parseDigits(text) {
  const digits = toWesternDigits(text).replace(/[,\s٬]/g, '');
  if (digits === '') return null;
  if (!/^-?\d+$/.test(digits)) return Number.NaN;
  return Number(digits);
}

/**
 * Cash amount input: accepts multiples of 5 only (C32). Accepts western or Arabic-Indic
 * digits and shows the value with thousands separators when not focused. Validation
 * shows after blur; `error` from the form wins.
 *
 * @param {{
 *   label: string,
 *   value: number | null | undefined,
 *   onChange: (value: number | null) => void,
 *   onBlur?: () => void,
 *   error?: string,
 *   hint?: string,
 *   required?: boolean,
 *   disabled?: boolean,
 *   id?: string,
 *   name?: string,
 *   className?: string,
 * }} props
 */
export const MoneyInput = forwardRef(function MoneyInput(
  {
    label,
    value,
    onChange,
    onBlur,
    error,
    hint = 'من مضاعفات 5',
    required = true,
    disabled,
    id: idProp,
    name,
    className,
  },
  ref,
) {
  const { id, hintId, errorId } = useFieldIds(idProp);
  const [text, setText] = useState(() =>
    value === null || value === undefined ? '' : String(value),
  );
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (focused) return;
    setText(value === null || value === undefined ? '' : String(value));
  }, [value, focused]);

  const parsed = parseDigits(text);
  const ownError = touched ? validateMoney(parsed, { required }) : null;
  const shownError = error || ownError;
  const display =
    !focused && typeof parsed === 'number' && !Number.isNaN(parsed) ? formatNumber(parsed) : text;

  return (
    <div className={cn('space-y-1.5', className)}>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          disabled={disabled}
          required={required}
          value={display}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy({ hint, error: shownError, hintId, errorId })}
          onFocus={() => setFocused(true)}
          onChange={(event) => {
            setText(event.target.value);
            const next = parseDigits(event.target.value);
            onChange(next === null || Number.isNaN(next) ? null : next);
          }}
          onBlur={() => {
            setFocused(false);
            setTouched(true);
            onBlur?.();
          }}
          className={cn(controlClasses(Boolean(shownError)), 'min-h-11 pe-14 text-start')}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-caption text-ink-muted"
        >
          {appConfig.currency.label}
        </span>
      </div>
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{shownError}</FieldError>
    </div>
  );
});
