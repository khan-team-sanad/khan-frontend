import { useId } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Search by tool name (G3). Controlled; the page owns the value and syncs it to the URL.
 *
 * @param {{ value: string, onChange: (v: string) => void, onSubmit?: (v: string) => void, size?: 'md' | 'lg' | 'hero', label?: string, placeholder?: string, submitLabel?: string, className?: string }} props
 *   With `onSubmit` the bar is a form with a submit button (used on the home page).
 */
export function SearchBar({
  value,
  onChange,
  onSubmit,
  size = 'md',
  label = 'ابحث عن أداة',
  placeholder = 'مثقب، سلم، غسالة ضغط…',
  submitLabel = 'ابحث',
  className,
}) {
  const id = useId();
  const large = size === 'lg';
  // Figma home hero: 58px, 20px corners, frosted white, dark submit button.
  const hero = size === 'hero';

  const field = (
    <div
      className={cn(
        'flex w-full items-center gap-2 border border-stone-line ps-4 transition focus-within:border-teal-700 focus-within:ring-4 focus-within:ring-teal-50',
        hero
          ? 'h-[58px] rounded-[20px] bg-white/95 pe-2 shadow-lift backdrop-blur'
          : 'rounded-control bg-white',
        !hero && (large ? 'min-h-14 pe-1.5 shadow-lift' : 'min-h-12 pe-1 shadow-soft'),
      )}
    >
      <Search
        aria-hidden="true"
        className={cn('shrink-0 text-ink-muted', hero ? 'h-4 w-4' : large ? 'h-6 w-6' : 'h-5 w-5')}
      />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          'min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-ink-muted/70 [&::-webkit-search-cancel-button]:hidden',
          hero ? 'text-sm' : 'text-body',
        )}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-stone hover:text-ink"
          aria-label="مسح البحث"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}
      {onSubmit ? (
        <button
          type="submit"
          className={cn(
            'inline-flex shrink-0 items-center font-bold text-white transition',
            hero
              ? 'h-[42px] gap-2 rounded-[14px] bg-ink px-6 text-sm hover:bg-ink/90'
              : 'min-h-11 rounded-[10px] bg-teal-700 px-5 hover:bg-teal-700/90',
          )}
        >
          {hero ? <Search aria-hidden="true" className="h-4 w-4" /> : null}
          {submitLabel}
        </button>
      ) : null}
    </div>
  );

  if (!onSubmit) return <div className={className}>{field}</div>;
  return (
    <form
      role="search"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      {field}
    </form>
  );
}
