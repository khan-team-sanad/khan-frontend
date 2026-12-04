import { useLocation, useNavigate } from 'react-router-dom';
import { Ban, CalendarCheck, Check, CircleCheck, ShoppingBag, ShoppingCart, X } from 'lucide-react';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { loginWithNext, paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/uiStore';
import { useCart } from '@/hooks/queries/useBookings';
import { useAddToCart, useRemoveFromCart } from '@/hooks/mutations/useBookingMutations';
import { cn } from '@/utils/cn';
import { flyToCart } from '@/utils/flyToCart';
import { Button } from '@/components/ui/Button';

/** The cart entry for this tool or package, or null. */
function findInCart(cart, kind, id) {
  if (!cart) return null;
  if (kind === CART_ITEM_KIND.PACKAGE) {
    const pkg = cart.packages.find((p) => String(p.id) === String(id));
    return pkg ? { kind, id: pkg.id } : null;
  }
  const line = cart.tools.find((l) => String(l.toolId) === String(id));
  return line ? { kind, id: line.id } : null;
}

/**
 * «أضف إلى السلة» for a tool or a package, on the server cart (khan-api Full, PM decision
 * 2026-12-03): signing in comes first, and the server holds the copies for a few minutes.
 * A package the server cannot complete is added as its available tools, with its notice.
 *
 * - `full`: the page's main action. `primary` makes it the screen's one orange button.
 * - `icon`: compact cart toggle for cards.
 * - `book`: «احجز الآن» on cards: adds the item if needed and opens the cart.
 *   With `primary`, the screen's one orange button (package page); teal otherwise.
 * - `toggle`: the cart toggle with its words («أضف إلى السلة» / «في السلة»); styled by `className`.
 *
 * `unavailable`: the server says no copy can be taken now (rented, or held in another
 * customer's cart, OQ-37). The button reads «غير متوفرة» and does nothing; a tool already in
 * this customer's cart still shows «في السلة» so it can be removed.
 *
 * @param {{ kind: 'TOOL' | 'PACKAGE', id: string | number, name: string, variant?: 'full' | 'icon' | 'book' | 'toggle', primary?: boolean, bookLabel?: string, unavailable?: boolean, className?: string }} props
 *   `bookLabel`: the text of the `book` button (default «احجز الآن»).
 */
export function AddToCartButton({
  kind,
  id,
  name,
  variant = 'full',
  primary,
  bookLabel = 'احجز الآن',
  unavailable = false,
  className,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const cart = useCart();
  const add = useAddToCart();
  const remove = useRemoveFromCart();
  const entry = findInCart(cart.data, kind, id);
  const busy = add.isPending || remove.isPending;
  const kindLabel = CART_ITEM_KIND.label(kind);

  // Staff accounts have no cart.
  if (token && !CUSTOMER_FEATURE_ROLES.includes(role)) return null;

  const onAdd = (event) => {
    // Captured now: React clears currentTarget once the handler returns.
    const origin = event?.currentTarget;
    if (!token) {
      toast.info('سجّل الدخول أولاً', 'تُحفظ السلة في حسابك، ونعيدك إلى هذه الصفحة.');
      navigate(loginWithNext(location.pathname + location.search));
      return;
    }
    add.mutate(
      { kind, id },
      {
        onSuccess: ({ notice }) => {
          flyToCart(origin);
          if (notice) toast.info('أُضيفت المتاحة فقط', notice);
          else toast.success('أُضيفت إلى السلة', `${kindLabel}: ${name}`);
        },
        onError: (error) => toast.error('تعذّرت الإضافة', error.message),
      },
    );
  };
  const onRemove = () =>
    entry &&
    remove.mutate(entry, {
      onSuccess: () => toast.info('أُزيلت من السلة', `${kindLabel}: ${name}`),
      onError: (error) => toast.error('تعذّرت الإزالة', error.message),
    });

  if (unavailable && !entry) {
    if (variant === 'icon') {
      return (
        <button
          type="button"
          disabled
          aria-label={`${name} غير متوفرة حالياً`}
          title="غير متوفرة"
          className={cn(
            'relative z-10 inline-flex h-10 w-11 shrink-0 cursor-not-allowed items-center justify-center rounded-control border border-stone-line bg-stone text-ink-muted',
            className,
          )}
        >
          <Ban aria-hidden="true" className="h-4 w-4" />
        </button>
      );
    }
    const compact = variant === 'book' && !primary;
    return (
      <button
        type="button"
        disabled
        aria-label={`${name} غير متوفرة حالياً`}
        className={cn(
          'relative z-10 inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-control border border-stone-line bg-stone font-bold text-ink-muted',
          compact ? 'h-10 w-full px-4 text-sm' : 'min-h-12 w-full px-5',
          className,
        )}
      >
        <Ban aria-hidden="true" className="h-4 w-4" />
        غير متوفرة
      </button>
    );
  }

  if (variant === 'book') {
    // «احجز الآن» on cards: put it in the cart (if not there yet) and open the cart.
    const onBook = (event) => {
      const origin = event?.currentTarget;
      if (entry) return navigate(paths.cart);
      if (!token) return onAdd();
      return add.mutate(
        { kind, id },
        {
          onSuccess: ({ notice }) => {
            // The header stays across pages, so the picture still lands on the cart icon.
            flyToCart(origin);
            if (notice) toast.info('أُضيفت المتاحة فقط', notice);
            navigate(paths.cart);
          },
          onError: (error) => toast.error('تعذّر الحجز', error.message),
        },
      );
    };
    return (
      <Button
        variant={primary ? 'primary' : 'secondary'}
        size="lg"
        fullWidth={!primary}
        onClick={onBook}
        loading={add.isPending}
        loadingText="جارٍ الإضافة…"
        aria-label={`${bookLabel}: ${name}`}
        className={cn(
          'relative z-10 !gap-2 !leading-6',
          // Figma: cards 40px / 14px bold with circle-check; the package page's orange
          // button 48px, 24×12 padding, 16px semibold with calendar-check, no shadow.
          primary
            ? '!h-12 !min-h-12 !px-6 !py-3 !text-base !font-semibold !shadow-none'
            : 'h-10 !min-h-10 !px-4 !text-sm',
          className,
        )}
        startIcon={
          primary ? (
            <CalendarCheck aria-hidden="true" className="h-4 w-4" />
          ) : (
            <CircleCheck aria-hidden="true" className="h-4 w-4" />
          )
        }
      >
        {bookLabel}
      </Button>
    );
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={entry ? onRemove : onAdd}
        disabled={busy}
        aria-pressed={Boolean(entry)}
        aria-label={entry ? `إزالة ${name} من السلة` : `أضف ${name} إلى السلة`}
        title={entry ? 'في السلة' : 'أضف إلى السلة'}
        className={cn(
          'relative z-10 inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-control border transition disabled:opacity-60',
          entry
            ? 'border-teal-700 bg-teal-700 text-white'
            : 'border-teal-300/60 bg-teal-50 text-teal-700 hover:border-teal-700',
          className,
        )}
      >
        {entry ? (
          <Check aria-hidden="true" className="h-4 w-4" />
        ) : (
          <ShoppingCart aria-hidden="true" className="h-4 w-4" />
        )}
      </button>
    );
  }

  if (variant === 'toggle') {
    return (
      <button
        type="button"
        onClick={entry ? onRemove : onAdd}
        disabled={busy}
        aria-pressed={Boolean(entry)}
        aria-label={entry ? `إزالة ${name} من السلة` : `أضف ${name} إلى السلة`}
        className={cn(
          'relative z-10 inline-flex shrink-0 items-center justify-center gap-2 transition disabled:opacity-60',
          className,
        )}
      >
        {entry ? (
          <Check aria-hidden="true" className="h-4 w-4" />
        ) : (
          <ShoppingCart aria-hidden="true" className="h-4 w-4" />
        )}
        {entry ? 'في السلة' : 'أضف إلى السلة'}
      </button>
    );
  }

  if (entry) {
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
          loading={remove.isPending}
          startIcon={<X aria-hidden="true" className="h-4 w-4" />}
        >
          إزالة
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant={primary === false ? 'secondary' : 'primary'}
      size="lg"
      fullWidth
      onClick={onAdd}
      loading={add.isPending}
      loadingText="جارٍ الإضافة…"
      className={className}
      startIcon={<ShoppingBag aria-hidden="true" className="h-5 w-5" />}
    >
      أضف إلى السلة
    </Button>
  );
}
