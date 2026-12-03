import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { useCategories, useCategoryNames, usePackages, useTools } from '@/hooks/queries/useCatalog';
import { HomeHero } from '@/components/home/HomeHero';
import { CategoryShowcase } from '@/components/home/CategoryShowcase';
import { HowItWorks } from '@/components/home/HowItWorks';
import { HOME_PACKAGES_MAX, PackagesBand } from '@/components/home/PackagesBand';
import { SectionHeading } from '@/components/common/SectionHeading';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';

/** Two full rows of three cards (Figma grid). */
const FEATURED_COUNT = 6;

/**
 * Home (P3.2): hero with the brand line and search, categories, featured tools,
 * «كيف يعمل», packages, and the consult band (C7). Each section handles its own
 * loading/empty/error state so one failing list never blanks the page (R8).
 */
export default function HomePage() {
  const tools = useTools({ pageSize: FEATURED_COUNT });
  const categories = useCategories();
  const categoryNames = useCategoryNames();
  const packages = usePackages({ pageSize: HOME_PACKAGES_MAX });
  const copy = HOME_COPY.featured;

  // «كيف تعمل؟» in the footer links here with a hash: scroll to that section.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const heroImages = [0, 1, 2].map((i) => tools.data?.items[i]?.imageUrl ?? null);

  return (
    <>
      <HomeHero images={heroImages} />
      <CategoryShowcase query={categories} />

      <section aria-labelledby="home-featured" className="container-page pb-14 sm:pb-20">
        <SectionHeading
          id="home-featured"
          eyebrow={copy.eyebrow}
          title={copy.title}
          lead={copy.lead}
          action={{ to: paths.tools, label: copy.seeAll }}
        />
        <CatalogGrid
          query={tools}
          categoryNames={categoryNames}
          skeletonCount={4}
          className="mt-8"
          empty={{ title: 'لا أدوات معروضة بعد', description: 'عُد قريباً.' }}
        />
      </section>

      <HowItWorks />
      <PackagesBand query={packages} />
    </>
  );
}
