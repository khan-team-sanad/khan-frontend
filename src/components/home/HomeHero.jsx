import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowLeft, Banknote, CalendarClock, Truck, Wallet } from 'lucide-react';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { SearchBar } from '@/components/catalog/SearchBar';
import { SmartImage } from '@/components/common/media/SmartImage';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

const TRUST_ICONS = { cash: Banknote, delivery: Truck, deposit: Wallet, rental: CalendarClock };

/** Three arch-framed photos floating over a teal arch: the logo's door, at hero scale. */
function HeroVisual({ images }) {
  // images[0] is the hero piece in front; the other two sit lower at the sides.
  const frames = [
    { img: 1, className: 'start-0 bottom-[8%] z-0 w-[32%] -rotate-3', delay: 0.25 },
    { img: 2, className: 'end-0 bottom-[16%] z-0 w-[32%] rotate-3', delay: 0.32 },
    { img: 0, className: 'inset-x-[25%] top-[9%] z-10', delay: 0.15 },
  ];
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-[5/4] w-full max-w-lg">
      <m.div
        className="arch absolute inset-x-[14%] bottom-0 top-0 overflow-hidden bg-teal"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="bg-diamonds absolute inset-0 text-ink/10" />
        <svg
          viewBox={LOGO_MARK_VIEWBOX}
          fill="currentColor"
          className="absolute inset-x-0 -bottom-[8%] mx-auto h-[55%] w-auto text-ink/15"
        >
          {LOGO_MARK_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
      </m.div>
      {frames.map((f) => (
        <m.div
          key={f.img}
          className={cn('absolute', f.className)}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: f.delay, ease: [0.22, 1, 0.36, 1] }}
        >
          <SmartImage
            src={images[f.img]}
            alt=""
            eager
            className="arch-soft aspect-[4/5] border-4 border-white shadow-lift"
          />
        </m.div>
      ))}
    </div>
  );
}

/**
 * Home hero (P3.2): the brand line, a search that opens the catalog, the screen's one
 * primary action, and the trust facts.
 *
 * @param {{ images: (string | null)[] }} props photos of featured tools for the visual
 */
export function HomeHero({ images }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const copy = HOME_COPY.hero;

  const search = (value) => {
    const query = value.trim();
    navigate(query ? `${paths.tools}?q=${encodeURIComponent(query)}` : paths.tools);
  };

  return (
    <section aria-labelledby="home-title" className="relative overflow-hidden bg-white">
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-y-0 end-0 w-1/2 text-teal/[0.07]"
      />
      <div className="container-page relative grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <m.div
          className="space-y-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 id="home-title" className="text-display lg:text-[52px] lg:leading-[72px]">
            {copy.titleLead} <span className="text-teal-700">{copy.titleAccent}</span>
          </h1>
          <p className="max-w-xl text-[17px] leading-8 text-ink-muted">{copy.lead}</p>

          <SearchBar
            value={q}
            onChange={setQ}
            onSubmit={search}
            size="lg"
            label={copy.searchLabel}
            className="max-w-xl"
          />

          <div className="flex flex-wrap gap-3">
            <Button
              to={paths.tools}
              size="lg"
              endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
            >
              {copy.primaryCta}
            </Button>
            <Button to={paths.packages} variant="quiet" size="lg">
              {copy.secondaryCta}
            </Button>
          </div>
        </m.div>

        <HeroVisual images={images} />
      </div>

      <div className="relative border-t border-stone-line/70 bg-stone/60">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-5 py-6 lg:grid-cols-4">
          {HOME_COPY.trust.map((item) => {
            const Icon = TRUST_ICONS[item.key];
            return (
              <li key={item.key} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-teal-700 shadow-soft"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-bold leading-6">{item.title}</span>
                  <span className="block text-caption font-normal text-ink-muted">{item.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
