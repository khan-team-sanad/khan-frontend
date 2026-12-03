import { Suspense, lazy } from 'react';
import { Building2, MapPinned, Truck, Undo2 } from 'lucide-react';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { needsLocation } from '@/utils/checkout';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { ChoiceCards } from './ChoiceCards';

// The map (leaflet) is its own chunk, loaded only when a location is needed (P9.3).
const LocationPicker = lazy(() => import('@/components/delivery/LocationPicker'));

function FeeMeta({ amount, pending }) {
  if (amount === undefined || amount === null) {
    return (
      <span className="text-caption font-normal text-ink-muted">
        {pending ? 'يُحسب حسب المسافة بعد تحديد موقعك' : 'مجاناً'}
      </span>
    );
  }
  return <PriceDisplay amount={amount} size="sm" className="text-teal-700" />;
}

/**
 * Step 1 (P4.4 ②): PICKUP or DELIVERY, SELF or COLLECTION, all four combinations (C50).
 * With DELIVERY or COLLECTION: one map point and one address text for both (C51).
 * The choice is set on the server cart when the step is left; the server prices delivery
 * by distance and the summary shows it before confirming (C52).
 *
 * @param {{
 *   draft: import('@/store/cartStore').BookingDraft,
 *   setDraft: (patch: object) => void,
 *   hq?: { lat: number, lng: number, addressText: string } | null,
 *   deliveryTotal?: number | null,
 *   fieldErrors?: { location?: string, addressText?: string },
 * }} props
 */
export function FulfillmentStep({ draft, setDraft, hq, deliveryTotal, fieldErrors = {} }) {
  const located = Boolean(draft.location && Number.isFinite(draft.location.lat));
  const showMap = needsLocation(draft);

  const setPoint = (p) =>
    setDraft({ location: { addressText: draft.location?.addressText ?? '', ...p } });
  const setAddress = (addressText) =>
    setDraft({
      location: { lat: draft.location?.lat ?? NaN, lng: draft.location?.lng ?? NaN, addressText },
    });

  return (
    <div className="space-y-8">
      <ChoiceCards
        legend="كيف تستلم الأدوات؟"
        value={draft.deliveryMethod}
        onChange={(deliveryMethod) => setDraft({ deliveryMethod })}
        options={[
          {
            value: DELIVERY_METHOD.PICKUP,
            title: 'أستلمها من المقر',
            description: hq?.addressText ?? 'من مقر الشركة.',
            icon: Building2,
            meta: <FeeMeta amount={undefined} />,
          },
          {
            value: DELIVERY_METHOD.DELIVERY,
            title: 'توصيل إلى موقعي',
            description: 'يوصلها سائق الشركة إلى العنوان الذي تحدده.',
            icon: Truck,
            meta: <FeeMeta amount={null} pending />,
          },
        ]}
      />

      <ChoiceCards
        legend="كيف تعيدها؟"
        value={draft.returnMethod}
        onChange={(returnMethod) => setDraft({ returnMethod })}
        options={[
          {
            value: RETURN_METHOD.SELF,
            title: RETURN_METHOD.label(RETURN_METHOD.SELF),
            description: 'تعيدها إلى المقر قبل موعد النهاية.',
            icon: Undo2,
            meta: <FeeMeta amount={undefined} />,
          },
          {
            value: RETURN_METHOD.COLLECTION,
            title: RETURN_METHOD.label(RETURN_METHOD.COLLECTION),
            description: 'يأتي السائق ليستلمها من عنوانك.',
            icon: MapPinned,
            meta: <FeeMeta amount={null} pending />,
          },
        ]}
      />

      {showMap ? (
        <section
          aria-labelledby="checkout-location"
          className="space-y-4 rounded-card border border-stone-line/70 bg-stone/50 p-4 sm:p-5"
        >
          <div>
            <h3 id="checkout-location" className="font-bold">
              موقع التوصيل والاستلام
            </h3>
            <p className="text-caption font-normal text-ink-muted">
              عنوان واحد للتوصيل والاستلام. تُحسب الرسوم بالمسافة من المقر.
            </p>
          </div>
          {hq ? (
            <Suspense fallback={<Skeleton className="h-72 w-full rounded-card sm:h-80" />}>
              <LocationPicker value={located ? draft.location : null} onChange={setPoint} hq={hq} />
            </Suspense>
          ) : (
            <Skeleton className="h-72 w-full rounded-card sm:h-80" />
          )}
          {fieldErrors.location ? (
            <p role="alert" className="text-caption text-status-danger">
              {fieldErrors.location}
            </p>
          ) : null}
          <Textarea
            label="وصف العنوان"
            required
            rows={2}
            placeholder="الحي، الشارع، البناء، الطابق، وأي علامة قريبة"
            value={draft.location?.addressText ?? ''}
            onChange={(e) => setAddress(e.target.value)}
            error={fieldErrors.addressText}
          />
          {typeof deliveryTotal === 'number' && deliveryTotal > 0 ? (
            <p className="flex items-baseline gap-2 text-caption font-normal text-ink-muted">
              رسوم التوصيل والاستلام لهذا العنوان:
              <PriceDisplay amount={deliveryTotal} size="sm" className="text-teal-700" />
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
