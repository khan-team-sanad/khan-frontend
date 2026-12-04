import { AnimatePresence, m } from 'framer-motion';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';

const SIZES = {
  sm: 'text-caption',
  md: 'text-body font-semibold',
  lg: 'text-heading',
};

/**
 * Shows a server-provided amount as is (R3): no arithmetic, no rounding.
 * The amount stays in the page's RTL flow so it reads «240 ل.س» (number, then currency);
 * the digits and separators keep their own order inside it.
 * @param {{ amount: number | null | undefined, unit?: string, size?: 'sm' | 'md' | 'lg', animateChange?: boolean, className?: string }} props
 *   `unit` e.g. "/ الساعة". `animateChange`: when the server sends a new amount, it rises in
 *   place of the old one (summaries that update live); never on first render.
 */
export function PriceDisplay({ amount, unit, size = 'md', animateChange = false, className }) {
  return (
    <span className={cn('inline-flex items-baseline gap-1', SIZES[size], className)}>
      {animateChange ? (
        <AnimatePresence mode="popLayout" initial={false}>
          <m.bdi
            key={String(amount)}
            className="whitespace-nowrap"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {formatPrice(amount)}
          </m.bdi>
        </AnimatePresence>
      ) : (
        <bdi className="whitespace-nowrap">{formatPrice(amount)}</bdi>
      )}
      {unit ? <span className="text-caption font-normal text-ink-muted">{unit}</span> : null}
    </span>
  );
}
