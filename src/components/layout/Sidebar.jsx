import { NavLink } from 'react-router-dom';
import { cn } from '@/utils/cn';

const itemClass = ({ isActive }) =>
  cn(
    'group relative flex items-center gap-3 rounded-control px-3 py-2.5 font-semibold no-underline transition hover:no-underline',
    isActive
      ? 'bg-teal-700 text-white shadow-soft'
      : 'text-stone/75 hover:bg-white/[0.06] hover:text-white',
  );

/**
 * Dashboard navigation built from a role's config (components/layout/navigation.js).
 * @param {{ config: { title: string, groups: { label?: string, items: { to: string, label: string, icon?: React.ComponentType, end?: boolean }[] }[] } }} props
 */
export function Sidebar({ config }) {
  return (
    <nav aria-label={config.title} className="space-y-6">
      {config.groups.map((group, index) => (
        <div key={group.label ?? index}>
          {group.label ? (
            <h2 className="mb-2 px-3 text-caption text-stone/65">{group.label}</h2>
          ) : null}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={itemClass}>
                    {Icon ? <Icon aria-hidden="true" className="h-5 w-5 shrink-0" /> : null}
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
