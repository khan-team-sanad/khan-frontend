import { cn } from '@/utils/cn';

/** Loading placeholder (R8). Decorative; pair with an accessible busy state on the region. */
export function Skeleton({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block animate-pulse rounded-control bg-stone-line/70 motion-reduce:animate-none',
        className,
      )}
    />
  );
}

/** A labelled loading region with N skeleton rows. */
export function SkeletonList({
  rows = 3,
  label = 'جارٍ التحميل…',
  className,
  rowClassName = 'h-20',
}) {
  return (
    <div role="status" aria-busy="true" className={cn('space-y-3', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn('w-full', rowClassName)} />
      ))}
    </div>
  );
}
