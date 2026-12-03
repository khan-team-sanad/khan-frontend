import { Link } from 'react-router-dom';
import { ChevronLeft, Package, Wrench } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Poses of the tools standing in the open box: a fan, the middle one highest. Hover or focus
 * spreads the fan a little; reduced motion keeps the pose without animating.
 */
const POSE = {
  start:
    'z-0 -rotate-[11deg] translate-y-3 group-hover:-rotate-[16deg] group-hover:translate-y-1 group-focus-visible:-rotate-[16deg]',
  middle: 'z-10 -translate-y-1 group-hover:-translate-y-4 group-focus-visible:-translate-y-4',
  end: 'z-0 rotate-[11deg] translate-y-3 group-hover:rotate-[16deg] group-hover:translate-y-1 group-focus-visible:rotate-[16deg]',
};

/** One tool: the first stands in the middle; two stand side by side; three make a fan. */
function fanOf(tools) {
  const [a, b, c] = tools;
  if (!b) return [[a, POSE.middle]];
  if (!c)
    return [
      [a, POSE.start],
      [b, POSE.end],
    ];
  return [
    [b, POSE.start],
    [a, POSE.middle],
    [c, POSE.end],
  ];
}

/** One tool card standing in the box: its picture, or a wrench and its name. */
function ToolTile({ tool, className }) {
  return (
    <span
      className={cn(
        '-mx-2.5 flex h-28 w-24 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-control',
        'border border-stone-line bg-white p-2 shadow-soft',
        'transition-transform duration-300 ease-out motion-reduce:transition-none',
        className,
      )}
    >
      {tool.imageUrl ? (
        <img
          src={tool.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      ) : (
        <>
          <Wrench aria-hidden="true" className="h-7 w-7 text-teal-700" />
          <span className="line-clamp-2 text-center text-caption font-normal">{tool.name}</span>
        </>
      )}
    </span>
  );
}

/**
 * A package drawn as an open toolbox (home page carousel): up to three of its tools stand in
 * the box, fanned out, with the box's rim, front and handle slot in front of them, so the card
 * reads as a kit and not as a single tool. Below: the name, the tools by name, and the prices
 * as the server sends them (R3). The whole card opens the package's page; the link is named by
 * the package title only.
 *
 * @param {{ pkg: import('@/api/mappers/catalog').Package, className?: string }} props
 */
export function PackageToolbox({ pkg, className }) {
  const titleId = `package-box-${pkg.id}`;

  return (
    <Link
      to={paths.package(pkg.id)}
      aria-labelledby={titleId}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white text-ink no-underline shadow-soft',
        'transition duration-300 hover:-translate-y-1 hover:no-underline hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      {/* The open box with its tools */}
      <div className="relative h-56 overflow-hidden bg-gradient-to-b from-teal-50 to-stone">
        <span
          aria-hidden="true"
          className="bg-diamonds pointer-events-none absolute inset-0 text-teal/[0.07]"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-14 flex items-end justify-center"
        >
          {fanOf(pkg.tools.slice(0, 3)).map(([tool, pose]) => (
            <ToolTile key={tool.id} tool={tool} className={pose} />
          ))}
        </span>

        {/* Box front, in front of the tools: rim, body, handle slot, side ribs */}
        <span aria-hidden="true" className="absolute inset-x-5 bottom-0 z-20 h-[4.5rem]">
          <span className="absolute inset-x-0 top-0 h-3 rounded-t-control bg-teal-300" />
          <span className="absolute inset-x-0 bottom-0 top-2.5 rounded-t-md bg-teal-700 shadow-lift" />
          <span className="absolute inset-x-0 top-5 mx-auto h-2 w-16 rounded-full bg-ink/40" />
          <span className="absolute inset-y-4 start-3 w-1 rounded-full bg-white/15" />
          <span className="absolute inset-y-4 end-3 w-1 rounded-full bg-white/15" />
        </span>
        <p className="absolute inset-x-5 bottom-2.5 z-30 flex items-center justify-center gap-1.5 text-caption text-white">
          <Package aria-hidden="true" className="h-4 w-4" />
          باقة · {formatDuration(pkg.tools.length, 'TOOL')}
        </p>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 id={titleId} className="line-clamp-1 text-heading group-hover:text-teal-700">
          {pkg.name}
        </h3>
        <p className="line-clamp-1 text-caption font-normal text-ink-muted">
          {pkg.tools.map((t) => t.name).join(' · ')}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-stone-line/70 pt-3">
          <div className="flex flex-col gap-0.5">
            <PriceDisplay amount={pkg.dailyPrice} unit="/ اليوم" className="text-ink" />
            <PriceDisplay amount={pkg.hourlyPrice} unit="/ الساعة" size="sm" />
          </div>
          <span className="inline-flex items-center gap-1 text-caption text-teal-700 group-hover:underline">
            افتح الباقة
            <ChevronLeft
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PackageToolboxSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white"
    >
      <Skeleton className="h-56 rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-7 w-1/2" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}
