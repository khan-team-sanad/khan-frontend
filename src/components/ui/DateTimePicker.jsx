import { useEffect, useState } from 'react';
import { cn } from '@/utils/cn';
import { damascusToIso, isoToDamascusParts } from '@/utils/dayjs';
import {
  FieldError,
  FieldHint,
  FieldLabel,
  controlClasses,
  describedBy,
  useFieldIds,
} from './Field';

/**
 * Date + time picker in Asia/Damascus wall-clock time (§5.5). Emits an ISO string with
 * offset, or null while incomplete. `min` (ISO) sets the earliest selectable date; the
 * server still validates the schedule (INVALID_SCHEDULE).
 *
 * @param {{
 *   label: string,
 *   value: string | null,
 *   onChange: (iso: string | null) => void,
 *   min?: string,
 *   max?: string,
 *   hint?: string,
 *   error?: string,
 *   required?: boolean,
 *   disabled?: boolean,
 *   id?: string,
 *   className?: string,
 * }} props
 */
export function DateTimePicker({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  error,
  required,
  disabled,
  id: idProp,
  className,
}) {
  const { id, hintId, errorId } = useFieldIds(idProp);
  const [parts, setParts] = useState(() => isoToDamascusParts(value));

  // Follow external value changes (e.g. a restored draft) without fighting local typing.
  useEffect(() => {
    const next = isoToDamascusParts(value);
    setParts((current) => {
      const currentIso = damascusToIso(current.date, current.time);
      return currentIso === value || (!value && !currentIso) ? current : next;
    });
  }, [value]);

  function update(patch) {
    const next = { ...parts, ...patch };
    setParts(next);
    onChange(damascusToIso(next.date, next.time));
  }

  const minDate = min ? isoToDamascusParts(min).date : undefined;
  const maxDate = max ? isoToDamascusParts(max).date : undefined;
  const describe = describedBy({ hint, error, hintId, errorId });

  return (
    <fieldset className={cn('space-y-1.5', className)} disabled={disabled}>
      <legend className="text-caption text-ink">
        {label}
        {required ? (
          <span className="ms-1 text-status-danger" aria-hidden="true">
            *
          </span>
        ) : null}
      </legend>
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
        <div className="space-y-1">
          <FieldLabel htmlFor={`${id}-date`} className="font-normal text-ink-muted">
            التاريخ
          </FieldLabel>
          <input
            id={`${id}-date`}
            type="date"
            dir="ltr"
            value={parts.date}
            min={minDate}
            max={maxDate}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describe}
            onChange={(event) => update({ date: event.target.value })}
            className={cn(controlClasses(Boolean(error)), 'min-h-11 text-start')}
          />
        </div>
        <div className="space-y-1">
          <FieldLabel htmlFor={`${id}-time`} className="font-normal text-ink-muted">
            الوقت (بتوقيت دمشق)
          </FieldLabel>
          <input
            id={`${id}-time`}
            type="time"
            dir="ltr"
            step={900}
            value={parts.time}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describe}
            onChange={(event) => update({ time: event.target.value })}
            className={cn(controlClasses(Boolean(error)), 'min-h-11 text-start')}
          />
        </div>
      </div>
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}
