import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, ShoppingBag } from 'lucide-react';
import { cartConflictFromError } from '@/api/mappers/cart';
import { paths } from '@/routes/routePaths';
import { useCartStore } from '@/store/cartStore';
import { useCart } from '@/hooks/queries/useBookings';
import { useConfirmBooking, useSetCartDelivery } from '@/hooks/mutations/useBookingMutations';
import { deliveryInput, missingForDelivery, missingForRental } from '@/utils/checkout';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { FormAlert } from '@/components/common/FormAlert';
import { CartSummary } from '@/components/cart/CartSummary';
import { CHECKOUT_STEPS, CheckoutSteps } from '@/components/checkout/CheckoutSteps';
import { FulfillmentStep } from '@/components/checkout/FulfillmentStep';
import { RentalStep } from '@/components/checkout/RentalStep';
import { ReviewStep } from '@/components/checkout/ReviewStep';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

const LEADS = [
  'من أين تستلم الأدوات، وكيف تعيدها؟',
  'بالساعة أو باليوم، وكم تحتاج؟ ثم خياران اختياريان.',
  'راجع كل شيء قبل التأكيد. المبالغ من الخادم كما هي.',
];

const LOCAL_MESSAGES = {
  location: 'حدّد موقعك على الخريطة.',
  addressText: 'اكتب وصف العنوان.',
  duration: 'المدة عدد صحيح من 1 فأكثر.',
};

function Page({ children }) {
  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: 'الرئيسية', to: paths.home },
          { label: 'السلة', to: paths.cart },
          { label: 'إتمام الحجز' },
        ]}
      />
      <h1 className="mb-8 mt-4 text-display">إتمام الحجز</h1>
      {children}
    </div>
  );
}

/**
 * Checkout on the server cart (khan-api Full, PM decision 2026-12-03), three steps:
 * delivery (set on the cart, priced by the server), rental type, duration and options, and
 * review. «تأكيد الحجز» confirms the cart; the booking is CONFIRMED at once (C20). A 409
 * means the server changed the cart: its new cart is shown with what changed (1.5).
 */
const STEP_SLIDE = {
  enter: (dir) => ({ opacity: 0, x: dir * -32 }),
  center: { opacity: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, x: dir * 32 }),
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const draft = useCartStore((s) => s.draft);
  const setDraft = useCartStore((s) => s.setDraft);
  const setStep = useCartStore((s) => s.setStep);
  const completeBooking = useCartStore((s) => s.completeBooking);
  const cart = useCart();
  const setDelivery = useSetCartDelivery();
  const confirm = useConfirmBooking();
  const [showErrors, setShowErrors] = useState(false);
  const [conflict, setConflict] = useState(null);
  // 1 forward, -1 back: the step content slides the way the customer is going.
  const [direction, setDirection] = useState(1);

  if (cart.isPending) {
    return (
      <Page>
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">جارٍ تحميل السلة…</span>
          <Skeleton className="h-12 rounded-card" />
          <Skeleton className="h-96 rounded-card" />
        </div>
      </Page>
    );
  }
  if (cart.isError) {
    return (
      <Page>
        <ErrorState error={cart.error} onRetry={() => cart.refetch()} />
      </Page>
    );
  }
  if (!cart.data?.count) {
    return (
      <Page>
        <EmptyState
          icon={<ShoppingBag className="h-9 w-9" />}
          title="سلتك فارغة"
          description="أضف أدوات أو باقات قبل إتمام الحجز. إن انتهت مهلة الحجز المؤقت، أضفها من جديد."
          action={
            <Button to={paths.tools} variant="secondary">
              تصفّح الأدوات
            </Button>
          }
        />
      </Page>
    );
  }

  const data = cart.data;
  const step = Math.min(draft.currentStep, CHECKOUT_STEPS.length - 1);
  const missing = [missingForDelivery(draft), missingForRental(draft)];
  const stepValid = missing.map((m0) => !m0.length);
  const furthest = stepValid[0] ? (stepValid[1] ? 2 : 1) : 0;
  const serverFields = setDelivery.error?.fields ?? {};
  const fieldErrors = Object.fromEntries(
    Object.entries(LOCAL_MESSAGES)
      .map(([key, msg]) => [
        key,
        showErrors && missing.flat().includes(key) ? msg : serverFields[key],
      ])
      .filter(([, v]) => v),
  );
  const isReview = step === CHECKOUT_STEPS.length - 1;

  const goTo = (i) => {
    setDirection(i >= step ? 1 : -1);
    setShowErrors(false);
    confirm.reset();
    setStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    if (!stepValid[step]) {
      setShowErrors(true);
      return;
    }
    if (step === 0) {
      // The server prices delivery from the cart's choice, so it is saved before moving on.
      setDelivery.mutate(deliveryInput(draft), { onSuccess: () => goTo(1) });
      return;
    }
    goTo(step + 1);
  };

  const onConfirm = () => {
    setConflict(null);
    confirm.mutate(
      {
        rentalType: draft.rentalType,
        duration: draft.duration,
        protectionSelected: draft.protectionSelected,
        technicianRequested: draft.technicianRequested,
      },
      {
        onSuccess: (booking) => {
          navigate(paths.bookingConfirmed(booking.id), { replace: true });
          completeBooking();
        },
        onError: (error) => setConflict(cartConflictFromError(error)),
      },
    );
  };

  const stepBody = [
    <FulfillmentStep
      key="f"
      draft={draft}
      setDraft={setDraft}
      deliveryTotal={data.summary.deliveryTotal}
      fieldErrors={fieldErrors}
    />,
    <RentalStep
      key="r"
      draft={draft}
      setDraft={setDraft}
      summary={data.summary}
      fieldErrors={fieldErrors}
    />,
    <ReviewStep key="v" draft={draft} cart={data} conflict={conflict} goTo={goTo} />,
  ][step];

  const actionError = step === 0 ? setDelivery.error : isReview && !conflict ? confirm.error : null;

  return (
    <Page>
      <CheckoutSteps current={step} reachable={furthest} onSelect={goTo} />

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section
          aria-labelledby="checkout-step-title"
          className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft sm:p-8"
        >
          <header className="mb-6 space-y-1">
            <h2 id="checkout-step-title" className="text-heading">
              {CHECKOUT_STEPS[step].title}
            </h2>
            <p className="text-ink-muted">{LEADS[step]}</p>
          </header>

          {/* RTL: forward comes in from the left and leaves to the right; back, the reverse. */}
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <m.div
              key={step}
              custom={direction}
              variants={STEP_SLIDE}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              {stepBody}
            </m.div>
          </AnimatePresence>

          {actionError && !Object.keys(actionError.fields ?? {}).length ? (
            <FormAlert className="mt-6">{actionError.message}</FormAlert>
          ) : null}

          <footer className="mt-8 flex flex-col-reverse gap-3 border-t border-stone-line/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
            {step > 0 ? (
              <Button
                variant="quiet"
                size="lg"
                onClick={() => goTo(step - 1)}
                startIcon={<ArrowRight aria-hidden="true" className="h-5 w-5" />}
              >
                السابق
              </Button>
            ) : (
              <Button to={paths.cart} variant="quiet" size="lg">
                العودة إلى السلة
              </Button>
            )}
            {isReview ? (
              <Button
                size="lg"
                onClick={onConfirm}
                disabled={!stepValid.every(Boolean)}
                loading={confirm.isPending}
                loadingText="جارٍ تأكيد الحجز…"
                startIcon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
              >
                تأكيد الحجز
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={next}
                loading={setDelivery.isPending}
                loadingText="جارٍ الحفظ…"
                endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
              >
                التالي: {CHECKOUT_STEPS[step + 1].title}
              </Button>
            )}
          </footer>
        </section>

        {/* Review already lists every amount: on phones the same summary below would repeat it. */}
        <aside
          className={
            isReview
              ? 'hidden space-y-4 lg:sticky lg:top-24 lg:block'
              : 'space-y-4 lg:sticky lg:top-24'
          }
        >
          <div className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
            <h2 className="mb-2 font-bold">ملخص السلة</h2>
            <CartSummary
              summary={data.summary}
              rentalType={step > 0 ? draft.rentalType : undefined}
              protectionSelected={step > 0 ? draft.protectionSelected : undefined}
              technicianRequested={step > 0 ? draft.technicianRequested : undefined}
            />
          </div>
          <p className="px-2 text-caption font-normal text-ink-muted">
            تدفع المبلغ نقداً حين تستلم الأدوات. لا دفع عبر الموقع.
          </p>
        </aside>
      </div>
    </Page>
  );
}
