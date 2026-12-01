import { cn } from '@/utils/cn';
import {
  LOGO_FULL_PATHS,
  LOGO_FULL_VIEWBOX,
  LOGO_MARK_PATHS,
  LOGO_MARK_VIEWBOX,
} from './logoPaths';

export const BRAND_NAME = 'خان';
export const BRAND_TAGLINE = 'استأجر، استخدم، أعِد';

/** Brand guide 1.1, page 10: the full logo is never narrower than 96 px. */
export const LOGO_FULL_MIN_WIDTH = 96;
/** Brand guide 1.1, page 4: the tagline appears only when the logo is at least 200 px wide. */
export const LOGO_TAGLINE_MIN_WIDTH = 200;

/**
 * The wordmark «خان» alone: the full logo's outlines minus the symbol, cropped to their
 * bounding box (measured from logoPaths.js). Lets the header place the name beside the mark.
 */
const LOGO_WORDMARK_PATHS = LOGO_FULL_PATHS.filter((d) => !LOGO_MARK_PATHS.includes(d));
const LOGO_WORDMARK_VIEWBOX = '4.61 332.53 284.8 131.29';

/** cn() does not merge classes, so the default colour applies only if none is passed. */
const hasTextColor = (className) =>
  /(^|\s)text-(ink|stone|teal|white|orange)([\s/-]|$)/.test(className ?? '');
const withColor = (className) => cn(!hasTextColor(className) && 'text-teal', className);

function LogoSvg({ viewBox, paths, className }) {
  return (
    <svg
      viewBox={viewBox}
      fill="currentColor"
      role="img"
      aria-label={BRAND_NAME}
      focusable="false"
      className={className}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/**
 * Brand logo (§4.2, brand guide 1.1 pages 4, 5, 10).
 *
 * PROVISIONAL (OQ-31): the shapes are extracted from the identity PDF's monochrome page
 * (the wordmark there is already converted to outlines). Swap logoPaths.js for the
 * designer's final SVG; callers do not change.
 *
 * - `mark`: the symbol alone, for anything below 96 px wide (headers). Size it with a
 *   height class; the default is h-10.
 * - `horizontal`: the symbol with the word «خان» beside it (header). Size with a height class.
 * - `full`: symbol above the word «خان», `width` in px (clamped to at least 96).
 *   The tagline renders only when asked for AND the width is at least 200 px.
 * - Color: teal on light by default (approved pair, 3.6:1). Pass a `text-*` class for
 *   the other approved pairs (ink on orange or teal, stone on ink).
 *
 * @param {{ variant?: 'mark' | 'horizontal' | 'full', width?: number, withTagline?: boolean, className?: string, taglineClassName?: string }} props
 *   `taglineClassName` recolours the tagline on dark or teal grounds (default teal-700 on light).
 */
export function Logo({
  variant = 'full',
  width = LOGO_FULL_MIN_WIDTH,
  withTagline = false,
  className,
  taglineClassName = 'text-teal-700',
}) {
  if (variant === 'horizontal') {
    // Mark at the start, the name beside it (RTL: name to the left). Size with a height class.
    return (
      <span
        role="img"
        aria-label={BRAND_NAME}
        className={cn('inline-flex h-10 shrink-0 items-center gap-2.5', withColor(className))}
      >
        <svg
          viewBox={LOGO_MARK_VIEWBOX}
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          className="h-full w-auto"
        >
          {LOGO_MARK_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        <svg
          viewBox={LOGO_WORDMARK_VIEWBOX}
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          className="h-[62%] w-auto"
        >
          {LOGO_WORDMARK_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
      </span>
    );
  }
  if (variant === 'mark') {
    return (
      <LogoSvg
        viewBox={LOGO_MARK_VIEWBOX}
        paths={LOGO_MARK_PATHS}
        className={cn('h-10 w-auto shrink-0', withColor(className))}
      />
    );
  }
  const logoWidth = Math.max(width, LOGO_FULL_MIN_WIDTH);
  const showTagline = withTagline && logoWidth >= LOGO_TAGLINE_MIN_WIDTH;
  return (
    <span
      className={cn('inline-flex flex-col items-center', withColor(className))}
      style={{ width: logoWidth }}
    >
      <LogoSvg viewBox={LOGO_FULL_VIEWBOX} paths={LOGO_FULL_PATHS} className="h-auto w-full" />
      {showTagline ? (
        <span className={cn('mt-3 whitespace-nowrap text-body', taglineClassName)}>
          {BRAND_TAGLINE}
        </span>
      ) : null}
    </span>
  );
}
