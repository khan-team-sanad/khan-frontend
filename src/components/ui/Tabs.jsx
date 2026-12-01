import { useId, useRef } from 'react';
import { cn } from '@/utils/cn';

/**
 * Controlled tabs following the WAI-ARIA tabs pattern. Arrow keys follow the reading
 * direction: in RTL, ArrowLeft moves to the next tab.
 *
 * @param {{
 *   tabs: { value: string, label: string, count?: number }[],
 *   value: string,
 *   onChange: (value: string) => void,
 *   label: string,
 *   children?: React.ReactNode,
 *   className?: string,
 * }} props
 */
export function Tabs({ tabs, value, onChange, label, children, className }) {
  const baseId = useId().replace(/:/g, '');
  const refs = useRef([]);

  function onKeyDown(event, index) {
    const rtl = document.documentElement.dir === 'rtl';
    const nextKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    let target = null;
    if (event.key === nextKey) target = (index + 1) % tabs.length;
    else if (event.key === prevKey) target = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;
    if (target === null) return;
    event.preventDefault();
    onChange(tabs[target].value);
    refs.current[target]?.focus();
  }

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        className="flex gap-1 overflow-x-auto border-b border-stone-line"
      >
        {tabs.map((tab, index) => {
          const selected = tab.value === value;
          return (
            <button
              key={tab.value}
              ref={(el) => {
                refs.current[index] = el;
              }}
              id={`${baseId}-tab-${tab.value}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                '-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-body font-semibold transition',
                selected
                  ? 'border-teal-700 text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {tab.label}
              {typeof tab.count === 'number' ? (
                <span className="ms-2 rounded-full bg-stone px-2 text-caption ltr-nums">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${value}`}
        tabIndex={0}
        className="pt-4 focus-visible:outline-offset-4"
      >
        {children}
      </div>
    </div>
  );
}
