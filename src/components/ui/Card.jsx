import { cn } from '@/utils/cn';

/**
 * @param {{ as?: React.ElementType, padded?: boolean, className?: string, children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>} props
 */
export function Card({ as: Tag = 'div', padded = true, className, children, ...rest }) {
  return (
    <Tag
      className={cn(
        'rounded-card border border-stone-line/70 bg-white shadow-soft',
        padded && 'p-5 sm:p-6',
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardTitle({ as: Tag = 'h2', className, children }) {
  return <Tag className={cn('text-body font-bold', className)}>{children}</Tag>;
}
