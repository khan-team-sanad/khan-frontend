import { TONE_CLASSES } from '@/constants/statusStyles';
import { cn } from '@/utils/cn';

/**
 * Small label. Always carries a word, never colour alone (§4.2).
 * @param {{ tone?: keyof TONE_CLASSES, icon?: React.ReactNode, className?: string, children: React.ReactNode }} props
 */
export function Badge({ tone = 'neutral', icon, className, children, ...rest }) {
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-caption',
        TONE_CLASSES[tone] ?? TONE_CLASSES.neutral,
        className,
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
