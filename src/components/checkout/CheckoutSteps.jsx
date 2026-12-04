import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatNumber } from '@/utils/formatPrice';

/** The backend's flow (khan-api Full): no start date; rental and options share a step. */
export const CHECKOUT_STEPS = Object.freeze([
  { key: 'fulfillment', title: 'التسليم والإرجاع' },
  { key: 'rental', title: 'الإيجار والخيارات' },
  { key: 'review', title: 'المراجعة' },
]);

/**
 * Progress through the checkout steps (P4.4). Completed steps are links back;
 * steps ahead of the furthest reachable one are disabled.
 *
 * @param {{ current: number, reachable: number, onSelect: (i: number) => void }} props
 */
export function CheckoutSteps({ current, reachable, onSelect }) {
  const pct = `${(current / (CHECKOUT_STEPS.length - 1)) * 100}%`;
  return (
    <nav aria-label="خطوات إتمام الحجز">
      {/* Phones: compact label and a bar. */}
      <div className="sm:hidden">
        <p className="mb-2 flex items-baseline justify-between text-caption">
          <span className="text-teal-700">
            الخطوة {formatNumber(current + 1)} من {formatNumber(CHECKOUT_STEPS.length)}
          </span>
          <span className="font-bold text-ink">{CHECKOUT_STEPS[current].title}</span>
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-stone-line/70" aria-hidden="true">
          <div
            className="h-full rounded-full bg-teal-700 transition-[width] duration-500"
            style={{ width: `max(8%, ${pct})` }}
          />
        </div>
      </div>

      <ol className="relative hidden items-start justify-between sm:flex">
        <span aria-hidden="true" className="absolute inset-x-[12%] top-5 h-0.5 bg-stone-line" />
        {/* The track fills from the first step to the current one. */}
        <span
          aria-hidden="true"
          className="absolute start-[12%] top-5 h-0.5 bg-teal-700 transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `calc(76% * ${current / (CHECKOUT_STEPS.length - 1)})` }}
        />
        {CHECKOUT_STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          const enabled = i <= reachable && !active;
          return (
            <li key={step.key} className="relative z-10 flex flex-1 flex-col items-center gap-2">
              <button
                type="button"
                disabled={!enabled}
                onClick={() => onSelect(i)}
                aria-current={active ? 'step' : undefined}
                // The visible number leads the name (WCAG 2.5.3, label in name).
                aria-label={`${formatNumber(i + 1)}. ${step.title}${done ? ' (مكتملة)' : ''}`}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full border-2 font-bold transition',
                  active &&
                    'border-teal-700 bg-teal-700 text-white shadow-lift ring-4 ring-teal-50',
                  done && 'border-teal-700 bg-white text-teal-700 hover:bg-teal-50',
                  !active && !done && 'border-stone-line bg-white text-ink-muted',
                  'disabled:cursor-default',
                )}
              >
                {done ? (
                  <Check aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <span className="ltr-nums">{formatNumber(i + 1)}</span>
                )}
              </button>
              <span
                className={cn(
                  'text-caption',
                  active ? 'text-ink' : done ? 'text-teal-700' : 'text-ink-muted',
                )}
              >
                {step.title}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
