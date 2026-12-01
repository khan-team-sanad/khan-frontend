import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Section title with an optional eyebrow, lead text and "see all" link.
 * @param {{ id?: string, eyebrow?: string, title: string, lead?: string, action?: { to: string, label: string }, align?: 'start' | 'center', as?: 'h1' | 'h2', className?: string }} props
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
  action,
  align = 'start',
  as: Tag = 'h2',
  className,
}) {
  const centered = align === 'center';
  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        centered && 'items-center text-center sm:flex-col sm:items-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl space-y-2', centered && 'mx-auto')}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <Tag id={id} className="text-heading sm:text-[30px] sm:leading-[44px]">
          {title}
        </Tag>
        {lead ? <p className="text-ink-muted">{lead}</p> : null}
      </div>
      {action ? (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-1.5 font-semibold no-underline hover:no-underline"
        >
          {action.label}
          <ArrowLeft
            aria-hidden="true"
            className="h-4 w-4 transition-transform group-hover:-translate-x-1"
          />
        </Link>
      ) : null}
    </div>
  );
}
