import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

/**
 * @typedef {{ id: string, label: string, amount: number | null, description?: string, muted?: boolean }} BreakdownLine
 * @typedef {{ id: string, title?: string, lines: BreakdownLine[] }} BreakdownSection
 */

/**
 * Renders whatever lines the server sent (P4.4), in order, with no arithmetic (R3).
 * Totals are passed in by the caller from the server response; this component never sums.
 * A future server line (e.g. a discount) shows up without code changes (§2.4).
 *
 * @param {{
 *   title?: string,
 *   sections: BreakdownSection[],
 *   total?: { label: string, amount: number | null },
 *   payable?: { label: string, amount: number | null, description?: string },
 *   stale?: boolean,
 *   className?: string,
 * }} props
 */
export function PriceBreakdown({ title, sections, total, payable, stale = false, className }) {
  return (
    <section
      aria-label={title ?? 'تفاصيل السعر'}
      aria-busy={stale || undefined}
      className={cn('rounded-card border border-stone-line bg-white', className)}
    >
      {title ? (
        <h2 className="border-b border-stone-line p-4 text-body font-bold">{title}</h2>
      ) : null}
      <div className={cn('transition-opacity', stale && 'opacity-50')}>
        {sections.map((section) =>
          section.lines.length === 0 ? null : (
            <div key={section.id} className="border-b border-stone-line p-4 last:border-b-0">
              {section.title ? (
                <h3 className="mb-2 text-caption text-ink-muted">{section.title}</h3>
              ) : null}
              <dl className="space-y-2">
                {section.lines.map((line) => (
                  <div key={line.id} className="flex items-start justify-between gap-4">
                    <dt className={cn(line.muted && 'text-ink-muted')}>
                      {line.label}
                      {line.description ? (
                        <span className="block text-caption font-normal text-ink-muted">
                          {line.description}
                        </span>
                      ) : null}
                    </dt>
                    <dd className={cn('shrink-0 font-semibold', line.muted && 'text-ink-muted')}>
                      <bdi className="whitespace-nowrap">{formatPrice(line.amount)}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ),
        )}
        {total ? (
          <div className="flex items-center justify-between gap-4 border-t border-stone-line p-4">
            <span className="font-bold">{total.label}</span>
            <bdi className="whitespace-nowrap text-body font-bold">{formatPrice(total.amount)}</bdi>
          </div>
        ) : null}
        {payable ? (
          <div className="flex items-center justify-between gap-4 rounded-b-card bg-teal-50 p-4">
            <span>
              <span className="block font-bold">{payable.label}</span>
              {payable.description ? (
                <span className="block text-caption font-normal text-ink-muted">
                  {payable.description}
                </span>
              ) : null}
            </span>
            <bdi className="whitespace-nowrap text-heading">{formatPrice(payable.amount)}</bdi>
          </div>
        ) : null}
      </div>
    </section>
  );
}
