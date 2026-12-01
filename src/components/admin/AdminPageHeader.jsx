import { Breadcrumbs } from '@/components/common/Breadcrumbs';

/**
 * Title row of an admin screen.
 * @param {{ title: React.ReactNode, subtitle?: React.ReactNode, breadcrumbs?: { label: string, to?: string }[], actions?: React.ReactNode, meta?: React.ReactNode }} props
 */
export function AdminPageHeader({ title, subtitle, breadcrumbs, actions, meta }) {
  return (
    <header className="mb-6 space-y-3">
      {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-heading sm:text-[30px] sm:leading-[44px]">{title}</h1>
          {subtitle ? <p className="text-ink-muted">{subtitle}</p> : null}
          {meta}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
