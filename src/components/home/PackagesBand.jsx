import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { SectionHeading } from '@/components/common/SectionHeading';
import { PackageToolbox, PackageToolboxSkeleton } from '@/components/home/PackageToolbox';
import { Reveal } from '@/components/ui/Reveal';

/** Box width: a fixed width in the scrolling row on phones, an equal share on wide screens. */
const BOX = 'w-[17rem] shrink-0 snap-start sm:w-72 lg:w-auto lg:max-w-[22rem] lg:flex-1';

/**
 * The link between two neighbouring boxes: a short strap with a rivet at each end, drawn in
 * the gap after every box but the last. Decorative only.
 */
function Strap() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -end-6 top-[58%] flex h-2 w-6 items-center justify-between"
    >
      <span className="absolute inset-x-0 h-1.5 rounded-full bg-teal-300" />
      <span className="relative -ms-1 h-2.5 w-2.5 rounded-full border-2 border-teal-700 bg-white" />
      <span className="relative -me-1 h-2.5 w-2.5 rounded-full border-2 border-teal-700 bg-white" />
    </span>
  );
}

/**
 * Packages teaser on the home page: each package is a toolbox, and the boxes stand in one
 * horizontal row joined by straps, so packages read as kits rather than as tool cards.
 * A box opens its package's page; «كل الباقات» opens the list. The row scrolls sideways on
 * narrow screens (snap per box). Hidden on error or when there are no packages, so a failing
 * list never blocks the home page.
 *
 * @param {{ query: import('@tanstack/react-query').UseQueryResult<import('@/api/mappers/catalog').Paged<import('@/api/mappers/catalog').Package>> }} props
 */
export function PackagesBand({ query }) {
  if (query.isError || (query.isSuccess && !query.data.items.length)) return null;
  const copy = HOME_COPY.packages;
  const items = query.data?.items.slice(0, 4) ?? [];

  return (
    <section
      aria-labelledby="home-packages"
      className="relative overflow-hidden bg-teal-50 py-14 sm:py-20"
    >
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-0 text-teal/[0.08]"
      />
      <div className="container-page relative">
        <SectionHeading
          id="home-packages"
          eyebrow={copy.eyebrow}
          title={copy.title}
          lead={copy.lead}
          action={{ to: paths.packages, label: copy.seeAll }}
        />
        <ul
          className={cn(
            '-mx-4 mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 pt-3',
            'sm:-mx-6 sm:px-6 lg:mx-0 lg:snap-none lg:overflow-visible lg:px-0',
          )}
        >
          {query.isPending
            ? [0, 1, 2].map((i) => (
                <li key={i} className={cn('relative', BOX)}>
                  <PackageToolboxSkeleton />
                </li>
              ))
            : items.map((pkg, i) => (
                <Reveal as="li" key={pkg.id} delay={i * 0.08} className={cn('relative', BOX)}>
                  <PackageToolbox pkg={pkg} />
                  {i < items.length - 1 ? <Strap /> : null}
                </Reveal>
              ))}
        </ul>
      </div>
    </section>
  );
}
