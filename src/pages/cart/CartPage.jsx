import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, LogIn, ShoppingBag, Timer } from 'lucide-react';
import { qk } from '@/api/queryKeys';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { loginWithNext, paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/uiStore';
import { useCart } from '@/hooks/queries/useBookings';
import { useRemoveFromCart } from '@/hooks/mutations/useBookingMutations';
import { formatDuration } from '@/utils/formatDuration';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CartItemRow } from '@/components/cart/CartItemRow';
import { CartSummary } from '@/components/cart/CartSummary';
import { Button } from '@/components/ui/Button';
import { Countdown } from '@/components/ui/Countdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function Shell({ children }) {
  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs items={[{ label: 'الرئيسية', to: paths.home }, { label: 'السلة' }]} />
      {children}
    </div>
  );
}

/**
 * The cart (P4.3) on the server (khan-api Full, PM decision 2026-12-03): tools and packages
 * held for the customer for a few minutes (the server's `expiresAt`), removable, with the
 * server's summary. Visitors are asked to sign in, since the cart lives in their account.
 */
export default function CartPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const cart = useCart();
  const remove = useRemoveFromCart();

  if (!token || !CUSTOMER_FEATURE_ROLES.includes(role)) {
    return (
      <Shell>
        <h1 className="mb-8 mt-4 text-display">السلة</h1>
        <EmptyState
          icon={<LogIn className="h-9 w-9" />}
          title="سجّل الدخول لترى سلتك"
          description="السلة محفوظة في حسابك، وتُحجز فيها الأدوات لك دقائق قليلة."
          action={
            <Button to={loginWithNext(location.pathname)} variant="secondary">
              تسجيل الدخول
            </Button>
          }
        />
      </Shell>
    );
  }

  if (cart.isPending) {
    return (
      <Shell>
        <div role="status" aria-busy="true" className="mt-8 space-y-3">
          <span className="sr-only">جارٍ تحميل السلة…</span>
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-28 rounded-card" />
        </div>
      </Shell>
    );
  }
  if (cart.isError) {
    return (
      <Shell>
        <ErrorState error={cart.error} onRetry={() => cart.refetch()} className="mt-8" />
      </Shell>
    );
  }

  const data = cart.data;
  const onRemove = (entry, name) =>
    remove.mutate(entry, {
      onSuccess: () => toast.info('أُزيلت من السلة', name),
      onError: (error) => toast.error('تعذّرت الإزالة', error.message),
    });

  return (
    <Shell>
      <div className="mb-8 mt-4 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-display">السلة</h1>
        {data?.count ? (
          <p className="text-ink-muted">{formatDuration(data.count, 'ITEM')}</p>
        ) : null}
      </div>

      {!data?.count ? (
        <EmptyState
          icon={<ShoppingBag className="h-9 w-9" />}
          title="سلتك فارغة"
          description="أضف أدوات أو باقات، ثم اختر نوع الإيجار ومدته وأكّد الحجز."
          action={
            <Button to={paths.tools} variant="secondary">
              تصفّح الأدوات
            </Button>
          }
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            {data.expiresAt ? (
              <div className="flex flex-wrap items-center gap-3 rounded-card border border-teal-700/20 bg-teal-50/70 p-4">
                <Timer aria-hidden="true" className="h-5 w-5 shrink-0 text-teal-700" />
                <p className="flex-1 text-caption font-normal text-ink">
                  {data.holdMessage ?? 'نحجز لك هذه الأدوات لدقائق. أكّد الحجز قبل انتهاء الوقت.'}
                </p>
                <Countdown
                  until={data.expiresAt}
                  label="ينتهي الحجز المؤقت بعد"
                  expiredText="انتهى الحجز المؤقت"
                  onExpire={() => queryClient.invalidateQueries({ queryKey: qk.cart })}
                />
              </div>
            ) : null}
            <ul className="space-y-3" aria-label="عناصر السلة">
              <AnimatePresence initial={false}>
                {data.packages.map((p) => (
                  <m.li
                    key={`p-${p.id}`}
                    layout
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                  >
                    <CartItemRow
                      kind={CART_ITEM_KIND.PACKAGE}
                      refId={p.id}
                      name={p.name}
                      imageUrl={p.lines[0]?.imageUrl ?? null}
                      subtitle={p.lines.map((l) => l.name).join('، ')}
                      hourlyPrice={p.hourlyPrice}
                      dailyPrice={p.dailyPrice}
                      removing={remove.isPending}
                      onRemove={() => onRemove({ kind: CART_ITEM_KIND.PACKAGE, id: p.id }, p.name)}
                    />
                  </m.li>
                ))}
                {data.tools.map((l) => (
                  <m.li
                    key={`t-${l.id}`}
                    layout
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                  >
                    <CartItemRow
                      kind={CART_ITEM_KIND.TOOL}
                      refId={l.toolId}
                      name={l.name}
                      imageUrl={l.imageUrl}
                      hourlyPrice={l.hourlyPrice}
                      dailyPrice={l.dailyPrice}
                      deposit={l.deposit}
                      removing={remove.isPending}
                      onRemove={() => onRemove({ kind: CART_ITEM_KIND.TOOL, id: l.id }, l.name)}
                    />
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
              <h2 className="mb-2 font-bold">ملخص السلة</h2>
              <CartSummary summary={data.summary} />
              <p className="mt-3 text-caption font-normal text-ink-muted">
                تختار نوع الإيجار ومدته في الخطوة التالية، ويبدأ الوقت عند التسليم.
              </p>
              <Button
                size="lg"
                fullWidth
                className="mt-6"
                onClick={() => navigate(paths.checkout)}
                endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
              >
                متابعة الحجز
              </Button>
            </div>
            <Button to={paths.tools} variant="quiet" fullWidth>
              إضافة أدوات أخرى
            </Button>
          </aside>
        </div>
      )}
    </Shell>
  );
}
