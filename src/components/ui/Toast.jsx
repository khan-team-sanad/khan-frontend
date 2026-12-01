import { useEffect } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useUiStore, TOAST_TONE } from '@/store/uiStore';
import { cn } from '@/utils/cn';

const TONES = {
  [TOAST_TONE.INFO]: { icon: Info, className: 'border-teal-300', iconClass: 'text-teal-700' },
  [TOAST_TONE.SUCCESS]: {
    icon: CheckCircle2,
    className: 'border-status-available/40',
    iconClass: 'text-status-available',
  },
  [TOAST_TONE.ERROR]: {
    icon: XCircle,
    className: 'border-status-danger/40',
    iconClass: 'text-status-danger',
  },
};

function ToastItem({ toast, onDismiss }) {
  const tone = TONES[toast.tone] ?? TONES[TOAST_TONE.INFO];
  const Icon = tone.icon;

  useEffect(() => {
    if (!toast.durationMs) return undefined;
    const handle = setTimeout(() => onDismiss(toast.id), toast.durationMs);
    return () => clearTimeout(handle);
  }, [toast.id, toast.durationMs, onDismiss]);

  return (
    <m.li
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={cn(
        'flex w-full items-start gap-3 rounded-card border bg-white p-4 shadow-lg',
        tone.className,
      )}
    >
      <Icon aria-hidden="true" className={cn('mt-0.5 h-5 w-5 shrink-0', tone.iconClass)} />
      <div className="flex-1">
        <p className="font-bold">{toast.title}</p>
        {toast.description ? <p className="text-ink-muted">{toast.description}</p> : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="rounded-control p-1 text-ink-muted hover:bg-stone"
        aria-label="إغلاق التنبيه"
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </m.li>
  );
}

/**
 * Toast region. Errors are also shown in place by the failing action (§5.2); toasts
 * are an extra, not the only channel.
 */
export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);
  const errors = toasts.filter((t) => t.tone === TOAST_TONE.ERROR);
  const others = toasts.filter((t) => t.tone !== TOAST_TONE.ERROR);

  const list = (items) => (
    <AnimatePresence initial={false}>
      {items.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
      ))}
    </AnimatePresence>
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2">
        <ul role="alert" aria-live="assertive" className="flex flex-col gap-2">
          {list(errors)}
        </ul>
        <ul role="status" aria-live="polite" className="flex flex-col gap-2">
          {list(others)}
        </ul>
      </div>
    </div>
  );
}
