import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SectionHeading } from '@/components/common/SectionHeading';
import { PackageCard, PackageCardSkeleton } from '@/components/packages/PackageCard';
import { Reveal } from '@/components/ui/Reveal';

/**
 * Packages teaser on a light teal band. Hidden on error or when there are no packages,
 * so a failing list never blocks the home page.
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
        <ul className="mt-8 grid gap-5 lg:grid-cols-2">
          {query.isPending
            ? [0, 1].map((i) => (
                <li key={i}>
                  <PackageCardSkeleton />
                </li>
              ))
            : items.map((pkg, i) => (
                <Reveal as="li" key={pkg.id} delay={i * 0.06} className="flex">
                  <PackageCard pkg={pkg} className="w-full" />
                </Reveal>
              ))}
        </ul>
      </div>
    </section>
  );
}
