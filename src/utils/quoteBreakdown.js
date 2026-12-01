import { formatNumber } from '@/utils/formatPrice';

/**
 * Turns a server Quote (or a Booking) into PriceBreakdown sections: labels and the
 * server's own amounts, in order. No arithmetic, no totals (R3).
 *
 * @param {{
 *   items: { name?: string, toolName?: string, available?: boolean, fromPackageId?: any, splitFromPackage?: boolean, rent?: number, priceAtBooking?: number, deposit?: number, depositAmountAtBooking?: number, protectionFee?: number, protectionFeeAtBooking?: number }[],
 *   packages: { id: any, name: string, price: number, split?: boolean }[],
 *   delivery?: { distanceKm?: number, deliveryAmount: number, collectionAmount: number } | null,
 *   technicianFee?: number | null,
 *   totals?: { technician?: number },
 * }} source
 * @returns {import('@/components/common/PriceBreakdown').BreakdownSection[]}
 */
export function breakdownSections(source) {
  const items = source.items.filter((i) => i.available !== false);
  const nameOf = (i) => i.name ?? i.toolName;
  const rentOf = (i) => i.rent ?? i.priceAtBooking;
  const depositOf = (i) => i.deposit ?? i.depositAmountAtBooking;
  const protectionOf = (i) => i.protectionFee ?? i.protectionFeeAtBooking;
  const intactPackages = source.packages.filter((p) => !p.split);
  const packageName = (id) => source.packages.find((p) => String(p.id) === String(id))?.name;
  const inIntactPackage = (i) =>
    i.fromPackageId !== null &&
    i.fromPackageId !== undefined &&
    !i.splitFromPackage &&
    intactPackages.some((p) => String(p.id) === String(i.fromPackageId));
  const suffix = (i) =>
    inIntactPackage(i) ? `ضمن باقة ${packageName(i.fromPackageId)}` : undefined;

  const rentLines = [
    ...intactPackages.map((p) => ({
      id: `pkg-${p.id}`,
      label: `باقة ${p.name}`,
      amount: p.price,
      description: items
        .filter((i) => String(i.fromPackageId) === String(p.id) && inIntactPackage(i))
        .map(nameOf)
        .join('، '),
    })),
    ...items
      .filter((i) => !inIntactPackage(i))
      .map((i, idx) => ({
        id: `rent-${idx}`,
        label: nameOf(i),
        amount: rentOf(i),
        description: i.splitFromPackage
          ? `من باقة ${packageName(i.fromPackageId)}، بسعرها المنفرد`
          : undefined,
      })),
  ];

  const depositLines = items.map((i, idx) => ({
    id: `dep-${idx}`,
    label: nameOf(i),
    amount: depositOf(i),
    description: suffix(i),
  }));

  const protectionLines = items
    .filter((i) => protectionOf(i) > 0)
    .map((i, idx) => ({ id: `prot-${idx}`, label: nameOf(i), amount: protectionOf(i) }));

  const delivery = source.delivery;
  const km =
    typeof delivery?.distanceKm === 'number'
      ? `${formatNumber(delivery.distanceKm)} كم من المقر`
      : undefined;
  const serviceLines = [
    ...(delivery && delivery.deliveryAmount > 0
      ? [{ id: 'delivery', label: 'رسم التوصيل', amount: delivery.deliveryAmount, description: km }]
      : []),
    ...(delivery && delivery.collectionAmount > 0
      ? [
          {
            id: 'collection',
            label: 'رسم الاستلام',
            amount: delivery.collectionAmount,
            description: km,
          },
        ]
      : []),
    ...(typeof source.technicianFee === 'number'
      ? [{ id: 'tech', label: 'أجر الفني', amount: source.technicianFee }]
      : []),
  ];

  return [
    { id: 'rent', title: 'الإيجار', lines: rentLines },
    {
      id: 'deposits',
      title: 'الودائع (تُسترد عند الإرجاع السليم)',
      lines: depositLines,
    },
    { id: 'protection', title: 'رسوم الحماية (غير مستردة)', lines: protectionLines },
    { id: 'services', title: 'الخدمات', lines: serviceLines },
  ];
}
