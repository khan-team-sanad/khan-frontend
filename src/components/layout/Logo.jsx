import { m } from 'framer-motion';
import { cn } from '@/utils/cn';
import {
  LOGO_FULL_PATHS,
  LOGO_FULL_VIEWBOX,
  LOGO_MARK_PATHS,
  LOGO_MARK_VIEWBOX,
  LOGO_WORDMARK_PATHS,
  LOGO_WORDMARK_VIEWBOX,
} from './logoPaths';

export const BRAND_NAME = 'خان';
export const BRAND_TAGLINE = 'استأجر، استخدم، أعِد';

/** Brand guide 1.1, page 10: the full logo is never narrower than 96 px. */
export const LOGO_FULL_MIN_WIDTH = 96;
/** Brand guide 1.1, page 4: the tagline appears only when the logo is at least 200 px wide. */
export const LOGO_TAGLINE_MIN_WIDTH = 200;

/**
 * Horizontal lockup geometry, in units of the approved image scaled to 400 high: the mark
 * 385 wide on the right, a gap of 80, the name 350 wide and 150 tall on the left, and the
 * tagline under it across the same width.
 */
const HORIZONTAL_BOX = {
  width: 815,
  height: 400,
  mark: { x: 430, width: 385 },
  word: { width: 350, height: 150, y: 125, yWithTagline: 70 },
  tagline: { baseline: 335, fontSize: 52 },
};

/**
 * Motion for the animated horizontal logo (header): on arrival the mark springs up and the
 * name slides out from it; on hover the mark sways and its diamond pulses. Only transforms
 * and opacity, so reduced motion (MotionConfig) leaves just a fade.
 */
const MARK_MOTION = {
  hidden: { opacity: 0, scale: 0.6, rotate: -14 },
  shown: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { type: 'spring', stiffness: 260, damping: 16 },
  },
  hover: { rotate: [0, -7, 5, 0], transition: { duration: 0.6, ease: 'easeInOut' } },
};
const DIAMOND_MOTION = {
  hidden: { scale: 0 },
  shown: { scale: 1, transition: { delay: 0.25, type: 'spring', stiffness: 400, damping: 12 } },
  hover: { scale: [1, 1.45, 1], transition: { duration: 0.5 } },
};
const WORD_MOTION = {
  hidden: { opacity: 0, x: 70 },
  shown: { opacity: 1, x: 0, transition: { delay: 0.18, duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};
const SVG_ORIGIN = { transformBox: 'fill-box', transformOrigin: 'center' };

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
 * The shapes come from the designer's master file (555.ai, see logoPaths.js).
 *
 * - `mark`: the symbol alone, for anything below 96 px wide (headers). Size it with a
 *   height class; the default is h-10.
 * - `horizontal`: the approved lockup, the symbol with the word «خان» beside it and, with
 *   `withTagline`, the tagline under the word (header, footer). Size with a height class.
 * - `full`: symbol above the word «خان», `width` in px (clamped to at least 96).
 *   The tagline renders only when asked for AND the width is at least 200 px.
 * - Color: teal on light by default (approved pair, 3.6:1). Pass a `text-*` class for
 *   the other approved pairs (ink on orange or teal, stone on ink).
 *
 * - `animated` (horizontal only): the arrival and hover motion above (header).
 *
 * @param {{ variant?: 'mark' | 'horizontal' | 'full', width?: number, withTagline?: boolean, animated?: boolean, className?: string, taglineClassName?: string }} props
 *   `taglineClassName` recolours the tagline on dark or teal grounds (default teal-700 on light).
 */
export function Logo({
  variant = 'full',
  width = LOGO_FULL_MIN_WIDTH,
  withTagline = false,
  animated = false,
  className,
  taglineClassName = 'text-teal-700',
}) {
  if (variant === 'horizontal') {
    // The approved horizontal lockup (2026-12-04): the mark at the start (right in RTL), the
    // name beside it, and under the name the tagline, as wide as the name, in a lighter tint.
    // One SVG in a 815 × 400 box measured from the approved image, so it scales as one piece.
    // Size it with a height class. Pass `withTagline` only where the lockup is at least
    // LOGO_TAGLINE_MIN_WIDTH px wide (about 100 px tall): below that the tagline is unreadable.
    const H = HORIZONTAL_BOX;
    // Static: plain elements. Animated: the same tree with motion variants.
    const Root = animated ? m.svg : 'svg';
    const G = animated ? m.g : 'g';
    const P = animated ? m.path : 'path';
    const motion = (variants) => (animated ? { variants, style: SVG_ORIGIN } : {});
    return (
      <Root
        {...(animated ? { initial: 'hidden', animate: 'shown', whileHover: 'hover' } : {})}
        viewBox={`0 0 ${H.width} ${H.height}`}
        fill="currentColor"
        role="img"
        aria-label={BRAND_NAME}
        focusable="false"
        className={cn('h-10 w-auto shrink-0', withColor(className))}
      >
        <svg x={H.mark.x} y={0} width={H.mark.width} height={H.height} viewBox={LOGO_MARK_VIEWBOX}>
          <G {...motion(MARK_MOTION)}>
            {LOGO_MARK_PATHS.map((d, i) =>
              // The second outline is the diamond in the arch.
              i === 1 ? <P key={i} d={d} {...motion(DIAMOND_MOTION)} /> : <path key={i} d={d} />,
            )}
          </G>
        </svg>
        <svg
          x={0}
          y={withTagline ? H.word.yWithTagline : H.word.y}
          width={H.word.width}
          height={H.word.height}
          viewBox={LOGO_WORDMARK_VIEWBOX}
        >
          <G {...motion(WORD_MOTION)}>
            {LOGO_WORDMARK_PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </G>
        </svg>
        {withTagline ? (
          <text
            x={H.word.width / 2}
            y={H.tagline.baseline}
            fontSize={H.tagline.fontSize}
            textAnchor="middle"
            direction="rtl"
            textLength={H.word.width}
            lengthAdjust="spacingAndGlyphs"
            opacity={0.6}
            className="font-sans font-normal"
          >
            {BRAND_TAGLINE}
          </text>
        ) : null}
      </Root>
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
