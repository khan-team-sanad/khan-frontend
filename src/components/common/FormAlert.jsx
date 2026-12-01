import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * In-place message for a failed (or completed) action (R10, §5.2): shown next to the form
 * that caused it, not only as a toast.
 *
 * @param {{ tone?: 'error' | 'success', title?: string, children?: React.ReactNode, action?: React.ReactNode, className?: string }} props
 */
export function FormAlert({ tone = 'error', title, children, action, className }) {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-control border p-3',
        tone === 'error'
          ? 'border-status-danger/30 bg-status-dangerBg text-ink'
          : 'border-status-available/30 bg-status-availableBg text-ink',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-1 h-5 w-5 shrink-0',
          tone === 'error' ? 'text-status-danger' : 'text-status-available',
        )}
      />
      <div className="flex-1 space-y-1">
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div>{children}</div> : null}
        {action ? <div className="pt-1">{action}</div> : null}
      </div>
    </div>
  );
}
