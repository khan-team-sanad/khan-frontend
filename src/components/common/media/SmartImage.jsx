import { useState } from 'react';
import { cn } from '@/utils/cn';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

/** Branded stand-in when an image is missing or fails: the logo mark on light teal. */
function ImageFallback({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex h-full w-full items-center justify-center bg-teal-50', className)}
    >
      <svg viewBox={LOGO_MARK_VIEWBOX} className="h-1/3 w-auto text-teal-300" fill="currentColor">
        {LOGO_MARK_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
    </span>
  );
}

/**
 * Lazy image with a fade-in, a fixed aspect box (no layout shift) and a branded fallback.
 *
 * @param {{ src?: string | null, alt: string, className?: string, imgClassName?: string, eager?: boolean, fit?: 'cover' | 'contain' }} props
 *   `className` sizes the box (e.g. aspect-[4/3]); `eager` for above-the-fold images.
 */
export function SmartImage({ src, alt, className, imgClassName, eager = false, fit = 'cover' }) {
  // Keyed by source, so switching `src` (e.g. in a gallery) starts fresh.
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  const loaded = loadedSrc === src;

  return (
    <span className={cn('relative block overflow-hidden bg-stone', className)}>
      {failed ? (
        <ImageFallback />
      ) : (
        <>
          {fit === 'contain' ? (
            // The same picture, enlarged and blurred, fills the bands `contain` leaves, so they
            // take the photo's own colours instead of flat grey. Same URL: one download.
            <img
              src={src}
              alt=""
              aria-hidden="true"
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className={cn(
                'pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-xl transition-opacity duration-300',
                loaded ? 'opacity-60' : 'opacity-0',
              )}
            />
          ) : null}
          <img
            src={src}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoadedSrc(src)}
            onError={() => setFailedSrc(src)}
            className={cn(
              'relative h-full w-full transition-opacity duration-300',
              fit === 'contain' ? 'object-contain' : 'object-cover',
              loaded ? 'opacity-100' : 'opacity-0',
              imgClassName,
            )}
          />
        </>
      )}
    </span>
  );
}
