import { Link } from 'react-router-dom';
import { FOOTER_COPY } from '@/content/footer';
import { paths } from '@/routes/routePaths';
import { telLink } from '@/utils/contactLinks';
import { Logo } from './Logo';

const LINK = 'text-stone/80 no-underline transition-colors hover:text-teal-300 hover:no-underline';

/** One footer entry: a page link, a phone link, or plain text when there is no page yet. */
function FooterEntry({ entry }) {
  if (entry.to)
    return (
      <Link to={entry.to} className={LINK}>
        {entry.label}
      </Link>
    );
  if (entry.tel)
    return (
      <a href={telLink(entry.tel)} className={LINK}>
        <bdi className="ltr-nums">{entry.label}</bdi>
      </a>
    );
  return <span className="text-stone/80">{entry.label}</span>;
}

/**
 * Footer on ink (UI/UX design, 2026-12-03): the brand with its slogan and a short line,
 * three columns of links, then a divider with the copyright and the legal links.
 * Stone logo on ink is an approved pair (guide p. 5).
 */
export function Footer() {
  const copy = FOOTER_COPY;

  return (
    <footer className="mt-auto bg-ink text-stone">
      <div className="container-page grid gap-10 pb-10 pt-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link
            to={paths.home}
            className="flex w-fit items-center no-underline hover:no-underline"
            aria-label="خان: الصفحة الرئيسية"
          >
            {/* 104 px tall = about 212 px wide: large enough for the tagline (brand guide p. 4). */}
            <Logo variant="horizontal" withTagline className="h-[104px] text-stone" />
          </Link>
          <p className="mt-5 font-bold leading-7">{copy.slogan}</p>
          <p className="mt-2 max-w-xs text-caption font-normal leading-7 text-stone/80">
            {copy.about}
          </p>
        </div>

        {copy.columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="flex h-10 items-center font-bold">{column.title}</p>
            <ul className="mt-5 space-y-2 text-caption font-normal leading-5">
              {column.links.map((entry) => (
                <li key={entry.label}>
                  <FooterEntry entry={entry} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container-page">
        <div className="flex flex-col gap-3 border-t border-white/15 py-6 text-xs text-stone/70 sm:flex-row sm:items-center sm:justify-between">
          <p>{copy.copyright}</p>
          <ul className="flex items-center gap-2">
            {copy.legal.map((entry, i) => (
              <li key={entry.label} className="flex items-center gap-2">
                {i > 0 ? <span aria-hidden="true">-</span> : null}
                <FooterEntry entry={entry} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
