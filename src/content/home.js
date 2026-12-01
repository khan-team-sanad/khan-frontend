/**
 * Home page copy (OQ-16): a short draft in Modern Standard Arabic, gathered here for review
 * at the P3 gate. Every claim maps to a decision in docs/requirements.md:
 * cash at handover (C3), instant confirmation (C20), delivery/collection (C46–C52),
 * deposit refunded on a sound return (C13, C23), hourly or daily rental (Booking.rentalType),
 * technician consultation (C7). No figures or promises beyond those.
 */
export const HOME_COPY = Object.freeze({
  hero: {
    eyebrow: 'أدوات للإيجار بالساعة أو باليوم',
    titleLead: 'لماذا تشتري؟',
    titleAccent: 'استأجر.',
    lead: 'اختر الأداة واحجز موعدك، واستلمها من المقر أو نوصلها إليك. تدفع نقداً عند التسليم، وتعيدها حين تنتهي.',
    searchLabel: 'ابحث عن أداة',
    primaryCta: 'تصفّح الأدوات',
    secondaryCta: 'الباقات الجاهزة',
  },
  trust: [
    { key: 'cash', title: 'نقداً عند التسليم', text: 'لا دفع عبر الموقع.' },
    { key: 'delivery', title: 'توصيل واستلام', text: 'أو استلمها من المقر بنفسك.' },
    { key: 'deposit', title: 'وديعة تُسترد', text: 'عند إرجاع الأداة سليمة.' },
    { key: 'rental', title: 'بالساعة أو باليوم', text: 'تدفع على قدر حاجتك.' },
  ],
  categories: {
    eyebrow: 'الأقسام',
    title: 'ابدأ من القسم',
    lead: 'كل قسم يجمع الأدوات التي تُستعمل لنوع واحد من الشغل.',
  },
  featured: {
    eyebrow: 'الأدوات',
    title: 'أدوات جاهزة للإيجار',
    lead: 'الأسعار كما هي، والتوافر يُفحص حين تختار موعدك.',
    seeAll: 'كل الأدوات',
  },
  steps: {
    eyebrow: 'كيف يعمل',
    title: 'أربع خطوات، من السلة إلى الإرجاع',
    items: [
      { key: 'choose', title: 'اختر', text: 'تصفّح الأدوات والباقات، وأضف ما تحتاجه إلى السلة.' },
      {
        key: 'book',
        title: 'احجز',
        text: 'حدّد الموعد والمدة وطريقة التسليم، فيُؤكَّد حجزك فوراً.',
      },
      {
        key: 'receive',
        title: 'استلم وادفع نقداً',
        text: 'استلم الأدوات من المقر أو بالتوصيل، وادفع المبلغ نقداً عند التسليم.',
      },
      {
        key: 'return',
        title: 'أعِد',
        text: 'أعد الأدوات في موعدها، وتُسترد وديعتك عند الإرجاع السليم.',
      },
    ],
  },
  packages: {
    eyebrow: 'الباقات',
    title: 'باقات لمهام كاملة',
    lead: 'أدوات تُستعمل معاً، بسعر واحد للباقة.',
    seeAll: 'كل الباقات',
  },
  consult: {
    eyebrow: 'قبل أن تحجز',
    title: 'محتار أي أداة تناسب شغلك؟',
    lead: 'اسأل فنّياً قبل أن تحجز: اتصل به أو راسله على واتساب.',
  },
});
