import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Reveal } from '@/components/ui/Reveal';

/** The banner features one package: the first the server lists. */
export const HOME_PACKAGES_MAX = 1;

/**
 * «باقات المشاريع الجاهزة» on the home page (Figma «Project bundle», 2026-12-03): one wide
 * soft-teal card with the picture at the end, and on the start side the line, the title, a lead
 * naming the featured package, its tools by name, and «استعرض الباقات» with a short note.
 * The package (name, tools, picture) comes from the server. Hidden on error or when there are
 * no packages, so a failing list never blocks the home page.
 *
 * Figma: 1280×338 card, 20px corners, 430×298 picture with 14px corners, 13/34/17/14px type.
 * The button is teal-700, a shade darker than the frame, for 4.5:1 contrast with white text.
 *
 * @param {{ query: import('@tanstack/react-query').UseQueryResult<import('@/api/mappers/catalog').Paged<import('@/api/mappers/catalog').Package>> }} props
 */
export function PackagesBand({ query }) {
  const pkg = query.data?.items[0];
  if (query.isError || (query.isSuccess && !pkg)) return null;
  const copy = HOME_COPY.packages;
  const image = pkg ? (pkg.imageUrl ?? pkg.tools.find((t) => t.imageUrl)?.imageUrl ?? null) : null;

  return (
    <section aria-labelledby="home-packages" className="bg-white py-10 sm:py-14">
      <div className="mx-auto w-full max-w-[1328px] px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-6 rounded-[20px] bg-teal-50 p-5 lg:flex-row lg:gap-[70px]">
            <div className="flex min-w-0 flex-1 flex-col pt-2.5 lg:ps-5">
              <p className="text-[13px] font-bold leading-5 text-teal-700">{copy.eyebrow}</p>
              <h2
                id="home-packages"
                className="mt-[15px] text-[26px] font-bold leading-10 text-ink sm:text-[34px] sm:leading-[53px]"
              >
                {copy.title}
              </h2>

              {pkg ? (
                <>
                  <p className="mt-[13px] text-[17px] font-normal leading-[26px] text-ink-muted">
                    {copy.lead}
                    <br />
                    {copy.featured(pkg.name)}
                  </p>
                  {pkg.tools.length ? (
                    <p className="mt-[22px] text-sm font-bold leading-[22px] text-teal-700">
                      {pkg.tools.map((t) => t.name).join(' + ')}
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="mt-[13px] space-y-2" aria-hidden="true">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="mt-5 h-5 w-1/3" />
                </div>
              )}

              <div className="mt-[34px] flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-10 lg:mt-auto">
                <Button
                  to={paths.packages}
                  variant="secondary"
                  className="h-12 w-full !text-[15px] sm:w-[230px]"
                >
                  {copy.seeAll}
                </Button>
                <p className="text-xs font-normal leading-[19px] text-ink-muted">{copy.note}</p>
              </div>
            </div>

            <SmartImage
              src={image}
              alt=""
              className="aspect-[430/298] w-full shrink-0 rounded-[14px] lg:w-[430px]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
