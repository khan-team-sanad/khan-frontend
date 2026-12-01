import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * @param {{ items: { label: string, to?: string }[], className?: string }} props
 *   The last item is the current page (no link).
 */
export function Breadcrumbs({ items, className }) {
  return (
    <nav aria-label="مسار التنقل" className={cn('text-caption font-normal', className)}>
      <ol className="flex flex-wrap items-center gap-1 text-ink-muted">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="inline-flex items-center gap-1">
              {item.to && !last ? (
                <Link to={item.to} className="text-ink-muted hover:text-teal-700">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={cn(last && 'text-ink')}>
                  {item.label}
                </span>
              )}
              {!last ? <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
