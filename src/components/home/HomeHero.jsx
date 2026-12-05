import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { BadgeCheck, Banknote, Check, Clock } from 'lucide-react';
import heroBackground from '@/assets/home-hero-bg.png';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SearchBar } from '@/components/catalog/SearchBar';

const TRUST_ICONS = { inspected: BadgeCheck, rental: Clock, cash: Banknote, deposit: Check };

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

      {/* Figma «Trust» strip: 128px band on background/subtle, four items spread across the
          1200px row; 24px icon, 20px gap, 17px bold title over a 13px muted line, 9px apart. */}
      <div className="relative bg-stone-line/50">
        <ul className="container-page grid grid-cols-1 gap-y-6 py-8 sm:grid-cols-2 sm:gap-x-6 lg:flex lg:min-h-[128px] lg:items-center lg:justify-between lg:py-0">
          {HOME_COPY.trust.map((item) => {
            const Icon = TRUST_ICONS[item.key];
            return (
              <li key={item.key} className="flex items-center gap-5">
                <Icon
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 text-teal-700"
                  strokeWidth={2}
                />
                <span className="flex flex-col gap-[9px]">
                  <span className="block text-[17px] font-bold leading-[26px] text-ink">
                    {item.title}
                  </span>
                  <span className="block text-[13px] font-normal leading-5 text-ink-muted">
                    {item.text}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
