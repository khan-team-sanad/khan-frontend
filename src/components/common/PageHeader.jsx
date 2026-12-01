import { cn } from '@/utils/cn';
import { Breadcrumbs } from './Breadcrumbs';

/**
 * Top band of a listing page: breadcrumbs, title, lead and an optional tools row
 * (search, filters). White band with the diamond lattice fading in from the end side.
 *
 * @param {{ breadcrumbs?: { label: string, to?: string }[], eyebrow?: string, title: string, lead?: React.ReactNode, children?: React.ReactNode, className?: string }} props
 */
export function PageHeader({ breadcrumbs, eyebrow, title, lead, children, className }) {
  return (
    <header
      className={cn('relative overflow-hidden border-b border-stone-line/70 bg-white', className)}
    >
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-y-0 end-0 w-1/3 text-teal/[0.07]"
      />
      <div className="container-page relative space-y-5 py-8 sm:py-10">
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}
        <div className="space-y-2">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1 className="text-display">{title}</h1>
          {lead ? <p className="max-w-2xl text-ink-muted">{lead}</p> : null}
        </div>
        {children}
      </div>
    </header>
  );
}
