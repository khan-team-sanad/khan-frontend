import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaQuery } from './useMediaQuery';

/**
 * State and controls for a horizontal scroll-snap carousel (one slide per `<li>` of the track).
 * The page is RTL: forward means scrolling towards the left, where `scrollLeft` goes from 0 to
 * negative values. Reduced motion jumps instead of scrolling smoothly.
 *
 * @param {number} count number of slides
 * @returns {{ trackRef: React.RefObject<HTMLElement>, index: number, canPrev: boolean, canNext: boolean, scrollable: boolean, prev: () => void, next: () => void, goTo: (i: number) => void }}
 */
export function useCarousel(count) {
  const trackRef = useRef(null);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [state, setState] = useState({ index: 0, canPrev: false, canNext: false });

  /** Width of one slide plus the gap after it. */
  const step = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild;
    if (!track || !first) return 0;
    const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  }, []);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const offset = Math.abs(track.scrollLeft);
    const max = track.scrollWidth - track.clientWidth;
    const size = step();
    setState({
      index: size ? Math.min(count - 1, Math.round(offset / size)) : 0,
      canPrev: offset > 4,
      canNext: offset < max - 4,
    });
  }, [count, step]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    track.addEventListener('scroll', onScroll, { passive: true });
    const observer =
      typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(measure) : null;
    observer?.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [measure]);

  const behavior = reduced ? 'auto' : 'smooth';
  const goTo = useCallback(
    (i) => trackRef.current?.scrollTo({ left: -i * step(), behavior }),
    [behavior, step],
  );
  const next = useCallback(
    () => trackRef.current?.scrollBy({ left: -step(), behavior }),
    [behavior, step],
  );
  const prev = useCallback(
    () => trackRef.current?.scrollBy({ left: step(), behavior }),
    [behavior, step],
  );

  return {
    trackRef,
    ...state,
    scrollable: state.canPrev || state.canNext,
    prev,
    next,
    goTo,
  };
}
