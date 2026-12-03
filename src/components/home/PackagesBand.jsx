import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { useCarousel } from '@/hooks/ui/useCarousel';
import { SectionHeading } from '@/components/common/SectionHeading';
import { PackageToolbox, PackageToolboxSkeleton } from '@/components/home/PackageToolbox';
import { IconButton } from '@/components/ui/IconButton';
import { Reveal } from '@/components/ui/Reveal';

/** Most packages shown in the carousel; «كل الباقات» opens the full list. */
export const HOME_PACKAGES_MAX = 8;

/**
 * Slide width: the next package always peeks at the edge, so the row reads as a carousel:
 * one and a bit on phones, one and a half on tablets, two and a half on wide screens.
 */
const SLIDE =
  'w-[82%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/1.6)] lg:w-[calc((100%-3rem)/2.5)]';

/**
 * Packages on the home page as a carousel of toolboxes: a scroll-snap track that also works
 * by touch and keyboard scrolling, with previous and next buttons and one dot per package.
 * No autoplay. A box opens its package's page; «كل الباقات» opens the list. Hidden on error
 * or when there are no packages, so a failing list never blocks the home page.
 *
 * @param {{ query: import('@tanstack/react-query').UseQueryResult<import('@/api/mappers/catalog').Paged<import('@/api/mappers/catalog').Package>> }} props
 */
export function PackagesBand({ query }) {
  const items = query.data?.items.slice(0, HOME_PACKAGES_MAX) ?? [];
  const slideCount = query.isPending ? 3 : items.length;
  const carousel = useCarousel(slideCount);

  if (query.isError || (query.isSuccess && !items.length)) return null;
  const copy = HOME_COPY.packages;

  return (
    <section
      aria-labelledby="home-packages"
      aria-roledescription="شريط عرض"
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

        <Reveal>
          <ul
            ref={carousel.trackRef}
            aria-label="الباقات"
            className={cn(
              'scrollbar-none mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto',
              '-mx-1 px-1 pb-3 pt-2',
            )}
          >
            {query.isPending
              ? [0, 1, 2].map((i) => (
                  <li key={i} className={SLIDE}>
                    <PackageToolboxSkeleton />
                  </li>
                ))
              : items.map((pkg, i) => (
                  <li
                    key={pkg.id}
                    aria-roledescription="شريحة"
                    aria-label={`${i + 1} من ${items.length}`}
                    className={SLIDE}
                  >
                    <PackageToolbox pkg={pkg} />
                  </li>
                ))}
          </ul>
        </Reveal>

        {items.length > 1 ? (
          <div className="mt-5 flex items-center justify-center gap-4">
            <IconButton
              label="الباقة السابقة"
              variant="outline"
              icon={<ChevronRight className="h-5 w-5" />}
              onClick={carousel.prev}
              disabled={!carousel.canPrev}
            />
            <div className="flex items-center gap-1">
              {items.map((pkg, i) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => carousel.goTo(i)}
                  aria-label={`الباقة ${i + 1}: ${pkg.name}`}
                  aria-current={i === carousel.index ? 'true' : undefined}
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'block h-2 rounded-full transition-all motion-reduce:transition-none',
                      i === carousel.index ? 'w-6 bg-teal-700' : 'w-2 bg-teal-300',
                    )}
                  />
                </button>
              ))}
            </div>
            <IconButton
              label="الباقة التالية"
              variant="outline"
              icon={<ChevronLeft className="h-5 w-5" />}
              onClick={carousel.next}
              disabled={!carousel.canNext}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
