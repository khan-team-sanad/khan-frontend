import { cn } from '@/utils/cn';
import { useMediaQuery } from '@/hooks/ui/useMediaQuery';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Admin table with the three states (R8). Columns: { key, header, cell(row), className }.
 * Horizontal scroll stays inside the table (§5.6). On phones each row becomes a card: the
 * first column as its title, the others as label and value, and columns without a header
 * (actions) at its foot, so nothing hides behind a sideways scroll.
 *
 * @param {{
 *   query: { isPending: boolean, isError: boolean, error?: any, refetch: () => void, isFetching?: boolean, isPlaceholderData?: boolean },
 *   rows: object[] | undefined,
 *   columns: { key: string, header: React.ReactNode, cell: (row: object) => React.ReactNode, className?: string }[],
 *   rowKey?: (row: object) => any,
 *   rowClassName?: (row: object) => string | false | undefined,
 *   empty: { icon: React.ReactNode, title: string, description?: string, action?: React.ReactNode },
 *   errorTitle?: string,
 *   minWidth?: number,
 *   caption?: string,
 * }} props
 */
export function DataTable({
  query,
  rows,
  columns,
  rowKey = (r) => r.id,
  rowClassName,
  empty,
  errorTitle = 'تعذّر تحميل البيانات',
  minWidth = 640,
  caption,
}) {
  const compact = useMediaQuery('(max-width: 767px)');
  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-2">
        <span className="sr-only">جارٍ التحميل…</span>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-control" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={errorTitle}
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  if (!rows?.length) return <EmptyState {...empty} />;

  if (compact) {
    const [first, ...rest] = columns;
    const fields = rest.filter((c) => c.header);
    const actions = rest.filter((c) => !c.header);
    return (
      <ul aria-label={caption} className={cn('space-y-3', query.isPlaceholderData && 'opacity-60')}>
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            className={cn(
              'rounded-card border border-stone-line/70 bg-white p-4 shadow-soft',
              rowClassName?.(row),
            )}
          >
            <div className="min-w-0 font-bold">{first.cell(row)}</div>
            {fields.length ? (
              <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t border-stone-line/60 pt-3">
                {fields.map((c) => (
                  <div key={c.key} className="contents">
                    <dt className="text-caption text-ink-muted">{c.header}</dt>
                    <dd className="min-w-0 text-end">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {actions.length ? (
              <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-stone-line/60 pt-3">
                {actions.map((c) => (
                  <span key={c.key}>{c.cell(row)}</span>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    );
  }

  return (
    // A focusable, labelled scroll region so the table scrolls by keyboard too (WCAG 2.1.1).
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={cn(
        'max-w-full overflow-x-auto rounded-card border border-stone-line/70 bg-white shadow-soft',
        '[-webkit-overflow-scrolling:touch]',
        query.isPlaceholderData && 'opacity-60',
      )}
    >
      <table className="w-full max-w-none text-start" style={{ minWidth }}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="bg-stone/70 text-caption text-ink-muted">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('px-4 py-3 text-start font-semibold', c.className)}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-line/60">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={cn('transition hover:bg-teal-50/30', rowClassName?.(row))}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle', c.className)}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Small filter bar container used above admin tables. */
export function FilterBar({ children }) {
  return (
    <div className="filter-bar mb-5 flex flex-wrap items-end gap-3 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft">
      {children}
    </div>
  );
}

export const filterControl =
  'min-h-10 rounded-control border border-stone-line bg-white px-3 text-body outline-none transition focus:border-teal-700';
