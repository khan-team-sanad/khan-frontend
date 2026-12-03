import { Link } from 'react-router-dom';
import { ChevronLeft, Wrench } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';

/** Compartments shown inside the box; the rest is summed up as «+n». */
const VISIBLE_TOOLS = 3;

/** The box's carry handle, an arch above the lid. */
function Handle({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'mx-auto block h-5 w-20 rounded-t-full border-[5px] border-b-0 border-teal-700',
        className,
      )}
    />
  );
}

/**
 * A package drawn as a toolbox (home page): a handle, a lid with the package's name and a
 * latch, and a body whose compartments hold its tools. The whole box opens the package's
 * page. On hover or focus the lid lifts a little, like a box being opened (reduced motion:
 * no movement). Prices are shown as the server sends them (R3).
 *
 * @param {{ pkg: import('@/api/mappers/catalog').Package, className?: string }} props
 */
export function PackageToolbox({ pkg, className }) {
  const shown = pkg.tools.slice(0, VISIBLE_TOOLS);
  const hidden = pkg.tools.length - shown.length;
  // The link is named by the title only; the tools and prices stay readable inside it.
  const titleId = `package-box-${pkg.id}`;

  return (
    <Link
      to={paths.package(pkg.id)}
      aria-labelledby={titleId}
      className={cn(
        'group flex h-full flex-col text-ink no-underline hover:no-underline',
        'rounded-card focus-visible:outline-offset-4',
        className,
      )}
    >
      <Handle className="transition-transform duration-300 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5 motion-reduce:transform-none" />

      {/* Lid */}
      <div
        className={cn(
          'relative z-10 rounded-t-control bg-teal-700 px-5 pb-4 pt-3 text-white shadow-soft',
          'origin-bottom transition-transform duration-300',
          'group-hover:-translate-y-1.5 group-hover:-rotate-1 group-focus-visible:-translate-y-1.5 group-focus-visible:-rotate-1',
          'motion-reduce:transform-none',
        )}
      >
        <p className="text-caption text-teal-50">
          باقة · {formatDuration(pkg.tools.length, 'TOOL')}
        </p>
        <h3 id={titleId} className="mt-0.5 line-clamp-1 text-heading">
          {pkg.name}
        </h3>
        {/* Latch */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-2.5 mx-auto h-5 w-10 rounded-md border-2 border-teal-700 bg-teal-300"
        />
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col rounded-b-card border-2 border-t-0 border-teal-700 bg-white shadow-soft transition-shadow duration-300 group-hover:shadow-lift">
        <SmartImage
          src={pkg.imageUrl}
          alt=""
          className="mx-3 mt-5 aspect-[16/9] overflow-hidden rounded-control"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
        />

        <ul aria-label="أدوات الباقة" className="mx-3 mt-3 grid grid-cols-2 gap-2">
          {shown.map((t) => (
            <li
              key={t.id}
              className="flex min-w-0 items-center gap-1.5 rounded-md border border-dashed border-teal-300 bg-teal-50 px-2 py-1.5 text-caption"
            >
              <Wrench aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span className="truncate">{t.name}</span>
            </li>
          ))}
          {hidden > 0 ? (
            <li className="flex items-center justify-center rounded-md border border-dashed border-stone-line bg-stone px-2 py-1.5 text-caption text-ink-muted">
              +{hidden} {hidden === 1 ? 'أداة' : 'أدوات'}
            </li>
          ) : null}
        </ul>

        <div className="mt-auto flex items-end justify-between gap-2 px-4 pb-4 pt-4">
          <div className="flex flex-col gap-0.5">
            <PriceDisplay amount={pkg.dailyPrice} unit="/ اليوم" className="text-ink" />
            <PriceDisplay amount={pkg.hourlyPrice} unit="/ الساعة" size="sm" />
          </div>
          <span className="inline-flex items-center gap-1 text-caption text-teal-700 group-hover:underline">
            افتح الباقة
            <ChevronLeft
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transform-none"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PackageToolboxSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full flex-col">
      <Handle className="border-stone-line" />
      <Skeleton className="h-[76px] rounded-b-none rounded-t-control" />
      <div className="flex-1 space-y-3 rounded-b-card border-2 border-t-0 border-stone-line bg-white p-3 pt-5">
        <Skeleton className="aspect-[16/9] w-full" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-7" />
          <Skeleton className="h-7" />
        </div>
        <Skeleton className="h-6 w-1/2" />
      </div>
    </div>
  );
}
