/**
 * Price breakdown sections of a confirmed booking, line by line as the server priced each
 * copy (rent, deposit, protection) plus the delivery fees. Display only: no sum here (R3);
 * the total shown beside it is the server's `rentalTotal`.
 *
 * @param {{ items: object[], delivery?: { deliveryAmount?: number | null, collectionAmount?: number | null } | null }} b
 */
export function bookingSections(b) {
  const line = (key, label, amount) => ({ id: key, label, amount });
  const withProtection = b.items.filter((i) => i.protectionFeeAtBooking);
  return [
    {
      id: 'rent',
      title: 'الإيجار',
      lines: b.items.map((i) => line(`r-${i.id}`, i.toolName, i.priceAtBooking)),
    },
    {
      id: 'deposits',
      title: 'الودائع (تُسترد عند الإرجاع السليم)',
      lines: b.items.map((i) => line(`d-${i.id}`, i.toolName, i.depositAmountAtBooking)),
    },
    {
      id: 'protection',
      title: 'رسوم الحماية (غير مستردة)',
      lines: withProtection.map((i) => line(`p-${i.id}`, i.toolName, i.protectionFeeAtBooking)),
    },
    {
      id: 'delivery',
      title: 'التوصيل والاستلام',
      lines: [
        b.delivery?.deliveryAmount ? line('del', 'التوصيل', b.delivery.deliveryAmount) : null,
        b.delivery?.collectionAmount ? line('col', 'الاستلام', b.delivery.collectionAmount) : null,
      ].filter(Boolean),
    },
  ].filter((section) => section.lines.length);
}
