import { CalendarCheck, HandCoins, RotateCcw, Search } from 'lucide-react';
import { HOME_COPY } from '@/content/home';
import { formatNumber } from '@/utils/formatPrice';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';

const ICONS = { choose: Search, book: CalendarCheck, receive: HandCoins, return: RotateCcw };

/** «كيف يعمل» (P3.2): choose → book → receive and pay cash → return. */
export function HowItWorks() {
  const copy = HOME_COPY.steps;
  return (
    <section
      aria-labelledby="home-steps"
      className="relative overflow-hidden bg-white py-14 sm:py-20"
    >
      <div className="container-page">
        <SectionHeading id="home-steps" eyebrow={copy.eyebrow} title={copy.title} align="center" />
        <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span
            aria-hidden="true"
            className="absolute inset-x-[12%] top-8 hidden border-t-2 border-dashed border-teal-300 lg:block"
          />
          {copy.items.map((step, i) => {
            const Icon = ICONS[step.key];
            return (
              <Reveal as="li" key={step.key} delay={i * 0.08} className="relative text-center">
                <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-700 text-white shadow-lift ring-8 ring-white">
                  <Icon aria-hidden="true" className="h-7 w-7" />
                  <span className="ltr-nums absolute -end-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-ink text-caption text-white">
                    {formatNumber(i + 1)}
                  </span>
                </span>
                <h3 className="mt-5 text-heading">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-ink-muted">{step.text}</p>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
