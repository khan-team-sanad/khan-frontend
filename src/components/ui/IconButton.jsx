import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

const VARIANTS = {
  quiet: 'text-ink hover:bg-stone-line/60',
  outline: 'border border-stone-line bg-white text-ink hover:bg-stone',
  secondary: 'bg-teal-700 text-white hover:bg-teal-700/90',
};

const SIZES = { sm: 'h-9 w-9', md: 'h-11 w-11' };

/**
 * Icon-only button. `label` is required: it becomes the accessible name.
 * @param {{ label: string, icon: React.ReactNode, variant?: keyof VARIANTS, size?: 'sm' | 'md' } & React.ButtonHTMLAttributes<HTMLButtonElement>} props
 */
export const IconButton = forwardRef(function IconButton(
  { label, icon, variant = 'quiet', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-control transition',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  );
});
