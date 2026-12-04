import { SearchX } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ToolCard, ToolCardSkeleton } from '@/components/common/ToolCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Reveal } from '@/components/ui/Reveal';

/** Figma (2026-12-03): 384px cards, three per row with 24px gaps in a 1200px container. */
export const GRID_CLASSES = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3';

/**
 * Tool grid with its three states (R8): skeleton cards, empty, error with retry.
 *
 * @param {{
 *   query: import('@tanstack/react-query').UseQueryResult<import('@/api/mappers/catalog').Paged<import('@/api/mappers/catalog').ToolCard>>,
 *   categoryNames?: Record<string, string>,
 *   skeletonCount?: number,
 *   empty?: { title: string, description?: string, action?: React.ReactNode },
 *   className?: string,
 * }} props
 */
export function CatalogGrid({ query, categoryNames = {}, skeletonCount = 8, empty, className }) {
  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className={cn(GRID_CLASSES, className)}>
        <span className="sr-only">جارٍ تحميل الأدوات…</span>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ToolCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        title="تعذّر تحميل الأدوات"
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
        className={className}
      />
    );
  }

  const items = query.data.items;
  if (!items.length) {
    return (
      <EmptyState
        icon={<SearchX className="h-9 w-9" />}
        title={empty?.title ?? 'لا توجد أدوات'}
        description={empty?.description}
        action={empty?.action}
        className={className}
      />
    );
  }

  return (
    <ul
      className={cn(
        GRID_CLASSES,
        'transition-opacity',
        query.isPlaceholderData && 'opacity-60',
        className,
      )}
      aria-busy={query.isFetching || undefined}
    >
      {items.map((tool, i) => (
        <Reveal as="li" key={tool.id} delay={Math.min(i, 7) * 0.04} className="flex">
          <ToolCard
            tool={tool}
            categoryName={categoryNames[String(tool.categoryId)]}
            eagerImage={i < 4}
            className="w-full"
          />
        </Reveal>
      ))}
    </ul>
  );
}
