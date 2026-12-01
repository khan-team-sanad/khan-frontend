import { useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useFocusTrap, useScrollLock } from '@/hooks/ui/useFocusTrap';
import { IconButton } from './IconButton';

const SIZES = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/**
 * Accessible dialog (§5.6): traps focus, closes with Esc and the backdrop, restores focus.
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   title: string,
 *   description?: string,
 *   children?: React.ReactNode,
 *   footer?: React.ReactNode,
 *   size?: 'sm' | 'md' | 'lg' | 'xl',
 *   dismissible?: boolean,
 *   initialFocusRef?: React.RefObject<HTMLElement>,
 * }} props
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  dismissible = true,
  initialFocusRef,
}) {
  const id = useId().replace(/:/g, '');
  const close = dismissible ? onClose : undefined;
  const ref = useFocusTrap(open, { onEscape: close, initialFocusRef });
  useScrollLock(open);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
          <m.div
            className="absolute inset-0 bg-ink/50"
            aria-hidden="true"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <m.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            aria-describedby={description ? `${id}-desc` : undefined}
            tabIndex={-1}
            className={cn(
              'relative flex max-h-[90vh] w-full flex-col rounded-card bg-white shadow-xl outline-none',
              SIZES[size],
            )}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-line p-5">
              <div>
                <h2 id={`${id}-title`} className="text-heading">
                  {title}
                </h2>
                {description ? (
                  <p id={`${id}-desc`} className="mt-1 text-ink-muted">
                    {description}
                  </p>
                ) : null}
              </div>
              {dismissible ? (
                <IconButton label="إغلاق" icon={<X className="h-5 w-5" />} onClick={onClose} />
              ) : null}
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
            {footer ? (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-line p-5">
                {footer}
              </div>
            ) : null}
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
