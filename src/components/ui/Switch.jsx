import { useId } from 'react';
import { cn } from '@/utils/cn';

/**
 * On/off switch (role="switch"). The visible label is the accessible name.
 * @param {{ checked: boolean, onChange: (checked: boolean) => void, label: string, description?: string, disabled?: boolean, className?: string }} props
 */
export function Switch({ checked, onChange, label, description, disabled, className }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <span>
        <span id={`${id}-label`} className="block text-body font-semibold">
          {label}
        </span>
        {description ? (
          <span id={`${id}-desc`} className="block text-caption font-normal text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'border-teal-700 bg-teal-700' : 'border-stone-line bg-stone-line',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
            // RTL: the "on" position is the inline end, which is the left side.
            checked ? '-translate-x-6' : '-translate-x-1',
          )}
        />
      </button>
    </div>
  );
}
