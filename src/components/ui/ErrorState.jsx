import { AlertTriangle, RotateCw } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from './Button';

/**
 * Error state with "retry" (R8).
 * @param {{ title?: string, error?: { message?: string } | null, message?: string, onRetry?: () => void, retrying?: boolean, className?: string }} props
 */
export function ErrorState({
  title = 'تعذّر تحميل البيانات',
  error,
  message,
  onRetry,
  retrying,
  className,
}) {
  const text = message ?? error?.message;
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-card border border-status-danger/20 bg-white px-6 py-12 text-center shadow-soft',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-status-dangerBg"
      >
        <AlertTriangle className="h-8 w-8 text-status-danger" />
      </span>
      <h2 className="text-body font-bold text-ink">{title}</h2>
      {text ? <p className="max-w-md text-ink">{text}</p> : null}
      {onRetry ? (
        <Button
          variant="quiet"
          onClick={onRetry}
          loading={retrying}
          startIcon={<RotateCw className="h-4 w-4" aria-hidden="true" />}
        >
          إعادة المحاولة
        </Button>
      ) : null}
    </div>
  );
}
