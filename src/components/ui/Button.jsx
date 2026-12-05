import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { Spinner } from './Spinner';

/**
 * Brand rules (§4.2):
 * - primary: orange with ink text. One per screen, for the action the screen exists for.
 * - secondary: teal-700 with white text.
 * - quiet: stone-line border with ink text.
 * - link: teal-700 text.
 */
export const BUTTON_VARIANTS = Object.freeze({
  primary: 'bg-orange text-ink shadow-soft hover:brightness-95 active:brightness-90',
  secondary: 'bg-teal-700 text-white shadow-soft hover:bg-teal-700/90 active:bg-teal-700/80',
  quiet:
    'border border-stone-line bg-white text-ink hover:border-teal-300 hover:bg-teal-50/60 active:bg-teal-50',
  link: 'text-teal-700 underline-offset-4 hover:underline px-0',
  /** Irreversible actions (delete, sign out): white on danger red, 6.5:1. */
  danger: 'bg-status-danger text-white shadow-soft hover:brightness-95 active:brightness-90',
});

const SIZES = {
  sm: 'min-h-9 px-3 text-caption gap-1.5',
  md: 'min-h-11 px-5 text-body font-semibold gap-2',
  lg: 'min-h-12 px-6 text-body font-bold gap-2',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
} = {}) {
  return cn(
    'group/btn inline-flex items-center justify-center rounded-control transition duration-150 active:scale-[0.97] motion-reduce:active:scale-100',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    BUTTON_VARIANTS[variant],
    variant === 'link' ? 'min-h-0 font-semibold' : SIZES[size],
    fullWidth && 'w-full',
    className,
  );
}

/**
 * @param {{
 *   variant?: 'primary' | 'secondary' | 'quiet' | 'link' | 'danger',
 *   size?: 'sm' | 'md' | 'lg',
 *   loading?: boolean,
 *   loadingText?: string,
 *   fullWidth?: boolean,
 *   to?: string,
 *   startIcon?: React.ReactNode,
 *   endIcon?: React.ReactNode,
 * } & React.ButtonHTMLAttributes<HTMLButtonElement>} props
 */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText,
    fullWidth = false,
    to,
    startIcon,
    endIcon,
    className,
    children,
    type = 'button',
    disabled,
    ...rest
  },
  ref,
) {
  const classes = buttonClasses({ variant, size, fullWidth, className });
  const content = (
    <>
      {loading ? <Spinner size="sm" /> : startIcon}
      <span>{loading && loadingText ? loadingText : children}</span>
      {!loading && endIcon ? (
        // The trailing icon (usually an arrow) leans forward on hover: left, in RTL.
        <span className="inline-flex transition-transform duration-200 group-hover/btn:-translate-x-1 motion-reduce:transform-none">
          {endIcon}
        </span>
      ) : null}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={cn(classes, 'no-underline hover:no-underline')} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
});
