import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatNumber } from '@/utils/formatPrice';
import { useFocusTrap, useScrollLock } from '@/hooks/ui/useFocusTrap';

const CONTROL =
  'inline-flex items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline-white';

/**
 * Full-screen photo viewer (lightbox): the picture whole on a dark see-through backdrop,
 * previous and next buttons on the sides, the position, and a close button. Arrow keys flip
 * (in RTL the right arrow goes back), Esc and a click on the backdrop close, focus is trapped
 * and restored (§5.6).
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   images: { id: string|number, url: string }[],
 *   index: number,
 *   onIndexChange: (index: number) => void,
 *   name: string,
 * }} props
 */
export function ImageViewer({ open, onClose, images, index, onIndexChange, name }) {
  const ref = useFocusTrap(open, { onEscape: onClose });
  useScrollLock(open);
  const count = images.length;
  const many = count > 1;
  const current = images[index] ?? null;
  const go = (next) => onIndexChange((next + count) % count);
  const position = `صورة ${formatNumber(index + 1)} من ${formatNumber(count)}`;

  function onKeyDown(event) {
    if (!many) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index + 1);
    }
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && current ? (
        <m.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={`صور ${name}`}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          className="fixed inset-0 z-50 flex items-center justify-center outline-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div
            aria-hidden="true"
            onClick={onClose}
            className="absolute inset-0 bg-ink/80 backdrop-blur-sm"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className={`${CONTROL} absolute end-4 top-4 z-10 h-11 w-11`}
          >
            <X aria-hidden="true" className="h-6 w-6" />
          </button>

          <m.img
            key={current.url}
            src={current.url}
            alt={many ? `${name}، ${position}` : name}
            className="pointer-events-none relative h-[80vh] w-[calc(100vw-2rem)] select-none object-contain sm:w-[calc(100vw-10rem)]"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
          />

          {many ? (
            <>
              <button
                type="button"
                onClick={() => go(index - 1)}
                aria-label="الصورة السابقة"
                className={`${CONTROL} absolute start-3 top-1/2 z-10 h-12 w-12 -translate-y-1/2 sm:start-6`}
              >
                <ChevronRight aria-hidden="true" className="h-7 w-7" />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
                aria-label="الصورة التالية"
                className={`${CONTROL} absolute end-3 top-1/2 z-10 h-12 w-12 -translate-y-1/2 sm:end-6`}
              >
                <ChevronLeft aria-hidden="true" className="h-7 w-7" />
              </button>
              <p
                aria-live="polite"
                className="ltr-nums absolute inset-x-0 bottom-5 z-10 mx-auto w-fit rounded-full bg-white/15 px-4 py-1 text-caption text-white backdrop-blur"
              >
                <span className="sr-only">{position}</span>
                <span aria-hidden="true">
                  {formatNumber(index + 1)} / {formatNumber(count)}
                </span>
              </p>
            </>
          ) : null}
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
