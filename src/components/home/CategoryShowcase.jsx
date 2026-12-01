import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Skeleton } from '@/components/ui/Skeleton';
import { Reveal } from '@/components/ui/Reveal';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

/** Link into the catalog filtered by a category (G3). */
export function categoryLink(id) {
  return `${paths.tools}?categoryId=${encodeURIComponent(String(id))}`;
}

/**
 * Category tiles. Categories carry no icon in the contract, so each tile shows the first
 * letter of its name in the logo's arch: typographic, and right for any category.
 *
 * @param {{ query: import('@tanstack/react-query').UseQueryResult<import('@/api/mappers/catalog').Category[]> }} props
 *   Hidden on error or when empty: the rest of the home page still works.
 */
export function CategoryShowcase({ query }) {
  if (query.isError || (query.isSuccess && !query.data.length)) return null;
  const copy = HOME_COPY.categories;

  return (
    <section aria-labelledby="home-categories" className="container-page py-14 sm:py-20">
      <SectionHeading
        id="home-categories"
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead}
      />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {query.isPending
          ? [0, 1, 2].map((i) => (
              <li key={i}>
                <Skeleton className="h-44 w-full rounded-card" />
              </li>
            ))
          : query.data.map((c, i) => (
              <Reveal as="li" key={c.id} delay={i * 0.06}>
                <Link
                  to={categoryLink(c.id)}
                  className="group relative flex h-full min-h-44 flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white p-6 text-ink no-underline shadow-soft transition duration-200 hover:-translate-y-1 hover:border-teal-300 hover:no-underline hover:shadow-lift motion-reduce:hover:translate-y-0"
                >
                  <svg
                    aria-hidden="true"
                    viewBox={LOGO_MARK_VIEWBOX}
                    fill="currentColor"
                    className="absolute -bottom-6 -end-6 h-36 w-auto text-teal-50 transition-colors group-hover:text-teal-300/40"
                  >
                    {LOGO_MARK_PATHS.map((d, j) => (
                      <path key={j} d={d} />
                    ))}
                  </svg>
                  <span
                    aria-hidden="true"
                    className="arch-soft relative mb-4 flex h-14 w-12 items-end justify-center bg-teal-700 pb-1.5 text-heading text-white"
                  >
                    {c.name.trim().charAt(0)}
                  </span>
                  <span className="relative text-heading group-hover:text-teal-700">{c.name}</span>
                  {c.description ? (
                    <span className="relative mt-1 text-ink-muted">{c.description}</span>
                  ) : null}
                  <span className="relative mt-auto inline-flex items-center gap-1.5 pt-4 font-semibold text-teal-700">
                    تصفّح القسم
                    <ArrowLeft
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                    />
                  </span>
                </Link>
              </Reveal>
            ))}
      </ul>
    </section>
  );
}
