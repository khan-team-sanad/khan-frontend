/**
 * «من نحن» copy (OQ-16): a draft for the company to review, like the home copy.
 * Every claim maps to a decision in docs/requirements.md:
 * company and owner tools (C2), instant confirmation (C20), cash at handover (C3),
 * delivery/collection (C46–C52), inspection and deposit refund (C13, C23),
 * technician consultation (C7), hourly or daily rental (Booking.rentalType).
 * No figures, history, locations or promises beyond those.
 */
export const ABOUT_COPY = Object.freeze({
  hero: {
    eyebrow: 'من نحن',
    title: 'خان: الأداة التي تحتاجها، حين تحتاجها',
    lead: 'منصة لتأجير الأدوات بالساعة أو باليوم. تحجز من الموقع، وتستلم الأداة من المقر أو نوصلها إليك، وتدفع نقداً عند التسليم، ثم تعيدها حين تنتهي.',
  },
  values: {
    eyebrow: 'ما نقدّمه',
    title: 'لماذا تستأجر من خان؟',
    items: [
      {
        key: 'tools',
        title: 'أدوات الشركة وأدوات أصحابها',
        text: 'نؤجّر أدواتنا، وأدواتاً يودعها أصحابها لدينا، وكلها تمرّ بالفحص نفسه.',
      },
      {
        key: 'confirm',
        title: 'حجز مؤكَّد فوراً',
        text: 'تختار الإيجار بالساعة أو باليوم، والمدة، وطريقة التسليم، فيُؤكَّد حجزك لحظة إرساله.',
      },
      {
        key: 'cash',
        title: 'نقداً عند التسليم',
        text: 'لا دفع عبر الموقع. تدفع حين تستلم الأداة.',
      },
      {
        key: 'deposit',
        title: 'فحص ووديعة تُسترد',
        text: 'نفحص الأداة عند التسليم والإرجاع، وتُسترد وديعتك عند الإرجاع السليم.',
      },
    ],
  },
  cta: {
    title: 'جاهز لتبدأ شغلك؟',
    lead: 'تصفّح الأدوات والباقات، واحجز ما تحتاجه.',
    primary: 'تصفّح الأدوات',
    secondary: 'الباقات الجاهزة',
  },
});
