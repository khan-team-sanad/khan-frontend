import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { Banknote, CalendarClock, Truck, Wallet } from 'lucide-react';
import heroBackground from '@/assets/home-hero-bg.png';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SearchBar } from '@/components/catalog/SearchBar';

const TRUST_ICONS = { cash: Banknote, delivery: Truck, deposit: Wallet, rental: CalendarClock };

/**
 * Home hero (P3.2, Figma 2026-12-03): one centred column over the mint background: the
 * headline in two lines, the lead, and the search that opens the catalog. Then the trust facts.
 * The accent line is brand orange as in Figma: a deliberate exception to the guide's rule against
 * orange text on light grounds, approved by the PM on 2026-12-03 at the designer's request.
 */
export function HomeHero() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const copy = HOME_COPY.hero;

  const search = (value) => {
    const query = value.trim();
    navigate(query ? `${paths.tools}?q=${encodeURIComponent(query)}` : paths.tools);
  };

  return (
    <section aria-labelledby="home-title" className="relative overflow-hidden bg-stone">
      <img
        src={heroBackground}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="container-page relative flex flex-col items-center justify-center py-16 text-center sm:py-20 lg:min-h-[523px]">
        <m.div
          className="w-full max-w-[1098px]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1
            id="home-title"
            className="text-[32px] font-bold leading-[48px] text-ink sm:text-[44px] sm:leading-[60px] lg:text-[56px] lg:leading-[72px]"
          >
            <span className="block">{copy.titleLead}</span>
            <span className="mt-3 block text-orange">{copy.titleAccent}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[790px] text-lg font-normal leading-8 text-ink-muted lg:text-xl">
            {copy.lead}
          </p>

          <SearchBar
            value={q}
            onChange={setQ}
            onSubmit={search}
            size="hero"
            label={copy.searchLabel}
            placeholder={copy.searchPlaceholder}
            submitLabel={copy.searchSubmit}
            className="mx-auto mt-11 max-w-[933px] text-start"
          />
        </m.div>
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
