import { cn } from '@/utils/cn';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Admin table with the three states (R8). Columns: { key, header, cell(row), className }.
 * Horizontal scroll stays inside the table (§5.6).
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
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft">
      {children}
    </div>
  );
}

export const filterControl =
  'min-h-10 rounded-control border border-stone-line bg-white px-3 text-body outline-none transition focus:border-teal-700';
