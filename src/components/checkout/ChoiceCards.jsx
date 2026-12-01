import { useId } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * A radio group drawn as cards (native radios, so arrow keys and screen readers work).
 *
 * @param {{
 *   legend: string,
 *   hideLegend?: boolean,
 *   value: string,
 *   onChange: (value: string) => void,
 *   options: { value: string, title: string, description?: React.ReactNode, meta?: React.ReactNode, icon?: React.ComponentType<{ className?: string }> }[],
 *   columns?: 1 | 2,
 *   className?: string,
 * }} props
 */
export function ChoiceCards({
  legend,
  hideLegend = false,
  value,
  onChange,
  options,
  columns = 2,
  className,
}) {
  const name = useId();
  return (
    <fieldset className={cn('space-y-3', className)}>
      <legend className={cn('mb-3 font-bold', hideLegend && 'sr-only')}>{legend}</legend>
      <div className={cn('grid gap-3', columns === 2 && 'sm:grid-cols-2')}>
        {options.map((opt) => {
          const selected = value === opt.value;
          const Icon = opt.icon;
          return (
            <label
              key={opt.value}
              className={cn(
                'relative flex cursor-pointer gap-3 rounded-card border-2 bg-white p-4 transition',
                'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700',
                selected
                  ? 'border-teal-700 shadow-soft'
                  : 'border-stone-line hover:border-teal-300',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {Icon ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition',
                    selected ? 'bg-teal-700 text-white' : 'bg-stone text-teal-700',
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{opt.title}</span>
                {opt.description ? (
                  <span className="mt-0.5 block text-caption font-normal text-ink-muted">
                    {opt.description}
                  </span>
                ) : null}
                {opt.meta ? <span className="mt-2 block">{opt.meta}</span> : null}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition',
                  selected ? 'border-teal-700 bg-teal-700 text-white' : 'border-stone-line',
                )}
              >
                {selected ? <Check className="h-3.5 w-3.5" /> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
