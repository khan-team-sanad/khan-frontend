import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import { BadgeCheck, Banknote, Check, Clock } from 'lucide-react';
import heroBackground from '@/assets/home-hero-bg.png';
import { HOME_COPY } from '@/content/home';
import { paths } from '@/routes/routePaths';
import { SearchBar } from '@/components/catalog/SearchBar';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

const TRUST_ICONS = { inspected: BadgeCheck, rental: Clock, cash: Banknote, deposit: Check };

const EASE = [0.22, 1, 0.36, 1];

/** The brand mark traces its outline, then fills in: the first thing the home page does. */
function DrawnMark() {
  return (
    <svg
      viewBox={LOGO_MARK_VIEWBOX}
      aria-hidden="true"
      focusable="false"
      className="mx-auto mb-6 h-14 w-auto text-teal sm:h-16"
    >
      {LOGO_MARK_PATHS.map((d, i) => (
        <m.path
          key={i}
          d={d}
          stroke="currentColor"
          strokeWidth={5}
          fill="currentColor"
          initial={{ pathLength: 0, fillOpacity: 0 }}
          animate={{ pathLength: 1, fillOpacity: 1 }}
          transition={{
            pathLength: { duration: 1.1, ease: 'easeInOut' },
            fillOpacity: { delay: 0.8, duration: 0.5 },
          }}
        />
      ))}
    </svg>
  );
}

/**
 * A line whose words rise one after another, starting at `delay` seconds. The spaces stay
 * plain text between the word boxes, so the line still wraps and reads as one sentence.
 */
function RisingWords({ text, delay = 0, className }) {
  const words = text.split(' ');
  return (
    <span className={className}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <m.span
            className="inline-block"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: delay + i * 0.07 }}
          >
            {word}
          </m.span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </span>
  );
}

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
        <div className="w-full max-w-[1098px]">
          <DrawnMark />
          <h1
            id="home-title"
            className="text-[32px] font-bold leading-[48px] text-ink sm:text-[44px] sm:leading-[60px] lg:text-[56px] lg:leading-[72px]"
          >
            <RisingWords text={copy.titleLead} delay={0.3} className="block" />
            <RisingWords text={copy.titleAccent} delay={0.75} className="mt-3 block text-orange" />
          </h1>
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 1.1 }}
          >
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
