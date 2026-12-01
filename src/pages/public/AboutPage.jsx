import { ArrowLeft, BadgeCheck, Banknote, ShieldCheck, Warehouse } from 'lucide-react';
import { ABOUT_COPY } from '@/content/about';
import { paths } from '@/routes/routePaths';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
import { HowItWorks } from '@/components/home/HowItWorks';

const VALUE_ICONS = { tools: Warehouse, confirm: BadgeCheck, cash: Banknote, deposit: ShieldCheck };

/**
 * «من نحن» (requested by the PM, 2026-11-30): what Khan is, what it offers, how it works.
 * Static copy only (OQ-16); no server data, so no loading or error state is needed.
 */
export default function AboutPage() {
  const { hero, values, cta } = ABOUT_COPY;
  return (
    <>
      <section aria-labelledby="about-title" className="relative overflow-hidden bg-white">
        <span
          aria-hidden="true"
          className="bg-diamonds pointer-events-none absolute inset-y-0 end-0 w-1/2 text-teal/[0.07]"
        />
        <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.3fr_1fr] lg:py-20">
          <Reveal className="space-y-5">
            <p className="eyebrow">{hero.eyebrow}</p>
            <h1 id="about-title" className="text-display lg:text-[48px] lg:leading-[68px]">
              {hero.title}
            </h1>
            <p className="max-w-2xl text-[17px] leading-8 text-ink-muted">{hero.lead}</p>
          </Reveal>
          <Reveal delay={0.1} className="flex justify-center">
            <span className="arch flex w-full max-w-xs items-end justify-center bg-teal px-10 pb-12 pt-20 shadow-lift">
              <Logo width={200} withTagline className="text-white" taglineClassName="text-white" />
            </span>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="about-values" className="bg-stone py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            id="about-values"
            eyebrow={values.eyebrow}
            title={values.title}
            align="center"
          />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.items.map((item, i) => {
              const Icon = VALUE_ICONS[item.key];
              return (
                <Reveal
                  as="li"
                  key={item.key}
                  delay={i * 0.06}
                  className="rounded-card border border-stone-line bg-white p-6 shadow-lift"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 items-center justify-center rounded-control bg-teal-50 text-teal-700"
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-[18px] font-bold leading-7">{item.title}</h3>
                  <p className="mt-2 text-ink-muted">{item.text}</p>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      <HowItWorks />

      <section aria-labelledby="about-cta" className="container-page pb-14 sm:pb-20">
        <div className="flex flex-col items-start gap-6 rounded-card bg-teal-700 px-6 py-10 text-white shadow-lift sm:px-10 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h2 id="about-cta" className="text-heading">
              {cta.title}
            </h2>
            <p className="text-white/85">{cta.lead}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              to={paths.tools}
              size="lg"
              endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
            >
              {cta.primary}
            </Button>
            <Button to={paths.packages} variant="quiet" size="lg" className="bg-white">
              {cta.secondary}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
