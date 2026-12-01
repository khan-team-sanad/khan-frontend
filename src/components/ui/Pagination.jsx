import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatNumber } from '@/utils/formatPrice';

/** Page numbers to show around the current page, with null for gaps. */
export function pageWindow(page, pageCount) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push(null);
    result.push(p);
  });
  return result;
}

/**
 * The page count comes from the server (`pageCount`), so this component does no arithmetic
 * on list totals beyond the window above.
 *
 * @param {{ page: number, pageCount: number, onChange: (page: number) => void, className?: string }} props
 */
export function Pagination({ page, pageCount, onChange, className }) {
  if (!pageCount || pageCount <= 1) return null;
  const items = pageWindow(page, pageCount);
  const btn =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-control border px-3 text-body transition disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <nav
      aria-label="التنقل بين الصفحات"
      className={cn('flex flex-wrap items-center justify-center gap-2', className)}
    >
      <button
        type="button"
        className={cn(btn, 'border-stone-line bg-white')}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="الصفحة السابقة"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
      {items.map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} className="px-1 text-ink-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`الصفحة ${formatNumber(p)}`}
            className={cn(
              btn,
              'ltr-nums',
              p === page ? 'border-teal-700 bg-teal-700 text-white' : 'border-stone-line bg-white',
            )}
          >
            {formatNumber(p)}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(btn, 'border-stone-line bg-white')}
        onClick={() => onChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="الصفحة التالية"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
    </nav>
  );
}
