import { Inbox } from 'lucide-react';
import { cn } from '@/utils/cn';

/** Empty list state (R8): the icon sits in the logo's arch on a light teal ground. */
export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-card border border-stone-line/70 bg-white px-6 py-12 text-center shadow-soft',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="arch mb-2 flex h-24 w-20 items-end justify-center bg-teal-50 pb-5 text-teal-700"
      >
        {icon ?? <Inbox className="h-9 w-9" />}
      </span>
      <h2 className="text-heading">{title}</h2>
      {description ? <p className="max-w-md text-ink-muted">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
