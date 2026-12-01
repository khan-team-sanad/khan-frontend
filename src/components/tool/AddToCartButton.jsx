import { Check, ShoppingBag, X } from 'lucide-react';
import { useCartStore, useInCart } from '@/store/cartStore';
import { toast } from '@/store/uiStore';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';

/**
 * «أضف إلى السلة» for a tool or a package (P3.4, P3.8). Works for visitors: the cart is
 * local, sign-in is asked for at checkout. Stores a reference only, never a price (R3).
 *
 * - `full`: the page's main action. `primary` makes it the screen's one orange button.
 * - `icon`: compact toggle for cards.
 *
 * @param {{ kind: 'TOOL' | 'PACKAGE', id: string | number, name: string, variant?: 'full' | 'icon', primary?: boolean, className?: string }} props
 */
export function AddToCartButton({ kind, id, name, variant = 'full', primary = true, className }) {
  const inCart = useInCart(kind, id);
  const add = useCartStore((s) => s.add);
  const remove = useCartStore((s) => s.remove);
  const kindLabel = CART_ITEM_KIND.label(kind);

  const onAdd = () => {
    add({ kind, id });
    toast.success('أُضيفت إلى السلة', `${kindLabel}: ${name}`);
  };
  const onRemove = () => {
    remove({ kind, id });
    toast.info('أُزيلت من السلة', `${kindLabel}: ${name}`);
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={inCart ? onRemove : onAdd}
        aria-pressed={inCart}
        aria-label={inCart ? `إزالة ${name} من السلة` : `أضف ${name} إلى السلة`}
        title={inCart ? 'في السلة' : 'أضف إلى السلة'}
        className={cn(
          'relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border transition',
          inCart
            ? 'border-teal-700 bg-teal-700 text-white'
            : 'border-stone-line bg-white text-ink hover:border-teal-700 hover:text-teal-700',
          className,
        )}
      >
        {inCart ? (
          <Check aria-hidden="true" className="h-5 w-5" />
        ) : (
          <ShoppingBag aria-hidden="true" className="h-5 w-5" />
        )}
      </button>
    );
  }

  if (inCart) {
    return (
      <div className={cn('flex flex-wrap items-center gap-3', className)}>
        <span className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-control border border-teal-700/30 bg-teal-50 px-5 font-bold text-teal-700">
          <Check aria-hidden="true" className="h-5 w-5" />
          في السلة
        </span>
        <Button
          variant="quiet"
          size="lg"
          onClick={onRemove}
          startIcon={<X aria-hidden="true" className="h-4 w-4" />}
        >
          إزالة
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant={primary ? 'primary' : 'secondary'}
      size="lg"
      fullWidth
      onClick={onAdd}
      className={className}
      startIcon={<ShoppingBag aria-hidden="true" className="h-5 w-5" />}
    >
      أضف إلى السلة
    </Button>
  );
}
