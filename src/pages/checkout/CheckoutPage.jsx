import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, ShoppingBag } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { paths } from '@/routes/routePaths';
import { useCartStore } from '@/store/cartStore';
import { useConfigPublic } from '@/hooks/queries/useCatalog';
import { useBookingQuote } from '@/hooks/queries/useBookings';
import { useCreateBooking } from '@/hooks/mutations/useBookingMutations';
import { buildCheckoutInput, missingForQuote } from '@/utils/checkout';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { FormAlert } from '@/components/common/FormAlert';
import { CHECKOUT_STEPS, CheckoutSteps } from '@/components/checkout/CheckoutSteps';
import { ScheduleStep } from '@/components/checkout/ScheduleStep';
import { FulfillmentStep } from '@/components/checkout/FulfillmentStep';
import { OptionsStep } from '@/components/checkout/OptionsStep';
import { ReviewStep } from '@/components/checkout/ReviewStep';
import { OrderSummary } from '@/components/checkout/OrderSummary';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

const LEADS = [
  'متى تحتاج الأدوات، ولكم من الوقت؟',
  'من أين تستلمها، وكيف تعيدها؟',
  'خياران اختياريان يناسبان شغلك.',
  'راجع كل شيء قبل التأكيد. الأسعار من الخادم كما هي.',
];

const LOCAL_MESSAGES = {
  startTime: 'اختر تاريخ البداية ووقتها.',
  duration: 'المدة عدد صحيح من 1 فأكثر.',
  location: 'حدّد موقعك على الخريطة.',
  addressText: 'اكتب وصف العنوان.',
};

const STEP_FIELDS = [['startTime', 'duration'], ['location', 'addressText'], [], []];
const STEP_ERROR_CODES = [[ERROR_CODE.INVALID_SCHEDULE], [ERROR_CODE.LOCATION_REQUIRED], [], []];

/**
 * Checkout (P4.4–P4.8): four steps kept in cartStore, a live server quote beside them,
 * and «تأكيد الحجز». The booking is CONFIRMED at once (C20). On ITEM_UNAVAILABLE the
 * customer is brought back to review with a fresh quote (P4.8).
 */
export default function CheckoutPage() {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const draft = useCartStore((s) => s.draft);
  const setDraft = useCartStore((s) => s.setDraft);
  const setStep = useCartStore((s) => s.setStep);
  const removeItem = useCartStore((s) => s.remove);
  const completeBooking = useCartStore((s) => s.completeBooking);
  const config = useConfigPublic();
  const create = useCreateBooking();
  const [showErrors, setShowErrors] = useState(false);

  const input = buildCheckoutInput(items, draft);
  const quote = useBookingQuote(input);
  const missing = missingForQuote(items, draft);
  const step = Math.min(draft.currentStep, CHECKOUT_STEPS.length - 1);

  const quoteError = quote.isError ? quote.error : null;
  const serverFields = quoteError?.fields ?? {};
  const stepValid = STEP_FIELDS.map(
    (fields, i) =>
      fields.every((f) => !missing.includes(f)) &&
      !(quoteError && STEP_ERROR_CODES[i].includes(quoteError.code)),
  );
  const reachable = Math.max(
    0,
    stepValid.findIndex((ok) => !ok),
  );
  const furthest = stepValid.every(Boolean) ? CHECKOUT_STEPS.length - 1 : reachable;

  const fieldErrors = Object.fromEntries(
    Object.entries(LOCAL_MESSAGES)
      .map(([key, msg]) => [key, showErrors && missing.includes(key) ? msg : serverFields[key]])
      .filter(([, v]) => v),
  );

  if (!items.length) {
    return (
      <div className="container-page max-w-2xl py-12">
        <h1 className="sr-only">إتمام الحجز</h1>
        <EmptyState
          icon={<ShoppingBag className="h-9 w-9" />}
          title="سلتك فارغة"
          description="أضف أدوات أو باقات قبل إتمام الحجز."
          action={
            <Button to={paths.tools} variant="secondary">
              تصفّح الأدوات
            </Button>
          }
        />
      </div>
    );
  }

  const goTo = (i) => {
    setShowErrors(false);
    create.reset();
    setStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const next = () => {
    if (!stepValid[step]) {
      setShowErrors(true);
      return;
    }
    goTo(step + 1);
  };

  const confirm = () =>
    create.mutate(input, {
      onSuccess: (booking) => {
        navigate(paths.bookingConfirmed(booking.id), { replace: true });
        completeBooking();
      },
      onError: (error) => {
        if (error.code === ERROR_CODE.ITEM_UNAVAILABLE) quote.refetch();
      },
    });

  const quoteData = quote.data ?? null;
  const unavailable = quoteData?.unavailableCount ?? 0;
  const isReview = step === CHECKOUT_STEPS.length - 1;
  const canConfirm =
    isReview &&
    quoteData &&
    !quote.isUpdating &&
    !quoteError &&
    unavailable === 0 &&
    stepValid.every(Boolean);
  const stepQuoteError =
    quoteError && (STEP_ERROR_CODES[step].includes(quoteError.code) || isReview)
      ? quoteError
      : null;

  const stepBody = [
    <ScheduleStep
      key="s"
      draft={draft}
      setDraft={setDraft}
      config={config.data}
      quote={quoteData}
      fieldErrors={fieldErrors}
    />,
    <FulfillmentStep
      key="f"
      draft={draft}
      setDraft={setDraft}
      hq={config.data?.hq}
      quote={quoteData}
      fieldErrors={fieldErrors}
    />,
    <OptionsStep key="o" draft={draft} setDraft={setDraft} quote={quoteData} />,
    <ReviewStep
      key="r"
      draft={draft}
      quote={quoteData}
      updating={quote.isUpdating}
      goTo={goTo}
      onRemove={removeItem}
    />,
  ][step];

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

          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={step}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.22 }}
            >
              {stepBody}
            </m.div>
          </AnimatePresence>

          {stepQuoteError && !Object.keys(serverFields).length ? (
            <FormAlert className="mt-6">{stepQuoteError.message}</FormAlert>
          ) : null}
          {create.error ? (
            <FormAlert
              className="mt-6"
              title={create.error.code === ERROR_CODE.ITEM_UNAVAILABLE ? 'تغيّر التوافر' : undefined}
            >
              {create.error.message}
              {create.error.code === ERROR_CODE.ITEM_UNAVAILABLE
                ? ' حدّثنا عرض السعر، فاحذف العنصر أو غيّر الموعد.'
                : null}
            </FormAlert>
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
                onClick={confirm}
                disabled={!canConfirm}
                loading={create.isPending}
                loadingText="جارٍ تأكيد الحجز…"
                startIcon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
              >
                تأكيد الحجز
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={next}
                endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
              >
                التالي: {CHECKOUT_STEPS[step + 1].title}
              </Button>
            )}
          </footer>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <OrderSummary
            quote={quoteData}
            updating={quote.isUpdating && Boolean(input)}
            compact
            waitingFor={
              missing.includes('startTime')
                ? 'اختر موعد البداية لنحسب السعر.'
                : missing.includes('location') || missing.includes('addressText')
                  ? 'حدّد موقع التوصيل لنحسب الرسوم.'
                  : null
            }
          />
          <p className="px-2 text-caption font-normal text-ink-muted">
            تدفع المبلغ نقداً حين تستلم الأدوات. لا دفع عبر الموقع.
          </p>
        </aside>
      </div>
    </div>
  );
}
