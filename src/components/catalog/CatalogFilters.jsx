import { cn } from '@/utils/cn';
import { Skeleton } from '@/components/ui/Skeleton';

function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        // Figma S02 «Category filter»: 36px pills, 20×8 padding, 13px; ink when selected.
        'inline-flex h-9 shrink-0 items-center rounded-full px-5 text-[13px] leading-5 transition',
        selected
          ? 'bg-ink font-bold text-white'
          : 'bg-stone font-normal text-ink-muted hover:bg-stone-line/60 hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/**
 * Category filter (G3) as a row of chips; scrolls sideways on small screens.
 * If categories fail to load the row is simply hidden: the list still works without it.
 *
 * @param {{ categories?: { id: string|number, name: string }[], isLoading?: boolean, value: string, onChange: (id: string) => void, className?: string }} props
 *   `value` is the selected categoryId as a string ('' = all).
 */
export function CatalogFilters({ categories, isLoading, value, onChange, className }) {
  if (isLoading) {
    return (
      <div className={cn('flex gap-2', className)} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
        ))}
      </div>
    );
  }
  if (!categories?.length) return null;

  return (
    <div role="group" aria-label="الأقسام" className={cn('-mx-4 px-4', className)}>
      <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
        <Chip selected={!value} onClick={() => onChange('')}>
          الكل
        </Chip>
        {categories.map((c) => (
          <Chip key={c.id} selected={value === String(c.id)} onClick={() => onChange(String(c.id))}>
            {c.name}
          </Chip>
        ))}
      </div>
    </div>
  );
}
