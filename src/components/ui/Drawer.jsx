import { useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useFocusTrap, useScrollLock } from '@/hooks/ui/useFocusTrap';
import { IconButton } from './IconButton';

/**
 * Side panel dialog. `side="start"` opens from the right in RTL.
 * @param {{ open: boolean, onClose: () => void, title: string, side?: 'start' | 'end', children?: React.ReactNode, className?: string }} props
 */
export function Drawer({ open, onClose, title, side = 'start', children, className }) {
  const id = useId().replace(/:/g, '');
  const ref = useFocusTrap(open, { onEscape: onClose });
  useScrollLock(open);

  if (typeof document === 'undefined') return null;
  // In RTL the inline start is the right edge: slide in from +x for "start".
  const offscreen = side === 'start' ? '100%' : '-100%';

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <m.div
            className="absolute inset-0 bg-ink/50"
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <m.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            tabIndex={-1}
            className={cn(
              'absolute inset-y-0 flex w-[85vw] max-w-xs flex-col bg-white shadow-xl outline-none',
              side === 'start' ? 'start-0' : 'end-0',
              className,
            )}
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between border-b border-stone-line p-4">
              <h2 id={`${id}-title`} className="text-body font-bold">
                {title}
              </h2>
              <IconButton label="إغلاق" icon={<X className="h-5 w-5" />} onClick={onClose} />
            </div>
            <div className="flex-1 overflow-y-auto p-4">{children}</div>
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
