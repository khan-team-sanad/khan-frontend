/**
 * Placeholder product images as inline SVG data URIs, so no binary assets ship with the app.
 * Each tool is drawn as a simple line illustration inside the brand's arch (the logo's door),
 * on brand colours. Mock-only: never part of production builds.
 */

const INK = '#171C23';
const TEAL = '#5F8787';
const TEAL_700 = '#456969';
const ORANGE = '#FF9F1B';

const BACKDROPS = [
  { bg: '#F4F2F3', arch: '#E3ECEC' },
  { bg: '#E3ECEC', arch: '#FFFFFF' },
  { bg: '#FFFFFF', arch: '#F4F2F3' },
];

/** Line drawings in a 400×400 box. Strokes use ink/teal, one orange accent. */
const GLYPHS = {
  drill: `
    <path d="M70 120h190a40 40 0 0 1 40 40v20a40 40 0 0 1-40 40H70z" fill="${TEAL}"/>
    <path d="M300 160h40v40h-40z" fill="${INK}"/><path d="M340 172h50v16h-50z" fill="${INK}"/>
    <path d="M120 220h70l-20 140h-70z" fill="${TEAL_700}"/>
    <path d="M90 330h110v40H90z" fill="${INK}"/>
    <circle cx="200" cy="170" r="16" fill="${ORANGE}"/>`,
  saw: `
    <circle cx="210" cy="230" r="120" fill="${TEAL}"/>
    <circle cx="210" cy="230" r="120" fill="none" stroke="${INK}" stroke-width="10" stroke-dasharray="14 10"/>
    <circle cx="210" cy="230" r="26" fill="${INK}"/>
    <path d="M60 110h230a30 30 0 0 1 30 30v30H60z" fill="${TEAL_700}"/>
    <path d="M230 60h90v50h-90z" fill="${INK}"/><circle cx="210" cy="230" r="10" fill="${ORANGE}"/>`,
  ladder: `
    <path d="M120 30l-50 370M280 30l50 370" stroke="${TEAL_700}" stroke-width="22" stroke-linecap="round"/>
    <path d="M112 90h176M103 160h194M94 230h212M85 300h230M76 370h248" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
    <rect x="160" y="18" width="80" height="24" rx="8" fill="${ORANGE}"/>`,
  washer: `
    <rect x="70" y="150" width="190" height="200" rx="26" fill="${TEAL}"/>
    <circle cx="120" cy="360" r="28" fill="${INK}"/><circle cx="220" cy="360" r="28" fill="${INK}"/>
    <path d="M260 220c60 0 60-120 120-120" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
    <path d="M90 150v-50h150v50" fill="none" stroke="${TEAL_700}" stroke-width="16" stroke-linejoin="round"/>
    <circle cx="165" cy="240" r="34" fill="${ORANGE}"/>`,
  screwdriver: `
    <path d="M90 130h150a36 36 0 0 1 36 36v8a36 36 0 0 1-36 36H90z" fill="${TEAL}"/>
    <path d="M276 160h80v20h-80z" fill="${INK}"/><path d="M356 162l30 8-30 8z" fill="${INK}"/>
    <path d="M120 210h70l-14 120h-56z" fill="${TEAL_700}"/>
    <rect x="96" y="320" width="110" height="50" rx="10" fill="${INK}"/>
    <rect x="130" y="150" width="60" height="16" rx="8" fill="${ORANGE}"/>`,
  vacuum: `
    <rect x="110" y="120" width="170" height="210" rx="40" fill="${TEAL}"/>
    <circle cx="150" cy="350" r="24" fill="${INK}"/><circle cx="240" cy="350" r="24" fill="${INK}"/>
    <path d="M280 190c80 0 80 140 20 180h-70" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
    <rect x="150" y="90" width="90" height="40" rx="14" fill="${TEAL_700}"/>
    <circle cx="195" cy="220" r="30" fill="${ORANGE}"/>`,
  grinder: `
    <path d="M60 170h220a36 36 0 0 1 0 72H60z" fill="${TEAL}"/>
    <circle cx="300" cy="206" r="80" fill="${TEAL_700}"/><circle cx="300" cy="206" r="22" fill="${INK}"/>
    <path d="M140 170v-60h50v60" fill="${INK}"/>
    <rect x="80" y="196" width="70" height="20" rx="10" fill="${ORANGE}"/>`,
  polisher: `
    <ellipse cx="200" cy="330" rx="150" ry="40" fill="${TEAL_700}"/>
    <rect x="150" y="230" width="100" height="90" rx="20" fill="${TEAL}"/>
    <path d="M200 230V70" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
    <path d="M140 70h120" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
    <circle cx="200" cy="275" r="18" fill="${ORANGE}"/>`,
  kit: `
    <rect x="50" y="150" width="300" height="200" rx="24" fill="${TEAL}"/>
    <path d="M140 150v-40a20 20 0 0 1 20-20h80a20 20 0 0 1 20 20v40" fill="none" stroke="${INK}" stroke-width="18"/>
    <rect x="50" y="225" width="300" height="20" fill="${TEAL_700}"/>
    <rect x="170" y="210" width="60" height="50" rx="10" fill="${ORANGE}"/>`,
};

/**
 * @param {keyof typeof GLYPHS} kind
 * @param {number} [variant] backdrop and framing variant
 */
export function placeholderImage(kind, variant = 0) {
  const { bg, arch } = BACKDROPS[variant % BACKDROPS.length];
  const glyph = GLYPHS[kind] ?? GLYPHS.kit;
  const zoom = variant % 2 === 0 ? 1 : 1.18;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
<rect width="800" height="600" fill="${bg}"/>
<path d="M210 600V250c0-60 30-105 75-135 40-27 80-45 115-62 35 17 75 35 115 62 45 30 75 75 75 135v350z" fill="${arch}"/>
<g transform="translate(400 345) scale(${zoom}) translate(-200 -200)">${glyph}</g>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' '))}`;
}
