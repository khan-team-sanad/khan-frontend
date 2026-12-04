/**
 * Home page copy (OQ-16): a short draft in Modern Standard Arabic, gathered here for review
 * at the P3 gate. Every claim maps to a decision in docs/requirements.md:
 * cash at handover (C3), instant confirmation (C20), delivery/collection (C46–C52),
 * deposit refunded on a sound return (C13, C23), hourly or daily rental (Booking.rentalType),
 * technician consultation (C7). No figures or promises beyond those.
 */
export const HOME_COPY = Object.freeze({
  hero: {
    // Figma hero (2026-12-03).
    titleLead: 'لا تشتري أداة تستعملها مرة في السنة.',
    titleAccent: 'استأجرها براحة، دقة، وأمان تام.',
    lead: 'معدات هندسية وصناعية أصلية مفحوصة بدقة فائقة. متاحة بنظام الساعة أو اليوم مع استرجاع لحظي للتأمين وحماية مسبقة للأعمال.',
    searchLabel: 'ابحث عن أداة',
    searchPlaceholder: 'ابحث عن اسم الأداة أو المعدة (مثقب، منشار، غسالة ضغط…)',
    searchSubmit: 'بحث',
  },
  trust: [
    // Figma «Trust» strip (2026-12-03), in reading order.
    { key: 'inspected', title: 'معدات مفحوصة', text: 'فحص فني قبل كل عملية تأجير' },
    { key: 'rental', title: 'إيجار على قد حاجتك', text: 'بالساعة أو اليوم، بأسعار واضحة' },
    { key: 'cash', title: 'دفع نقدي عند الاستلام', text: 'عاين معدّتك وادفع براحتك' },
    { key: 'deposit', title: 'تأمين مسترد فوراً', text: 'بعد الإعادة والفحص الفني' },
  ],
  categories: {
    eyebrow: 'الأقسام',
    title: 'ابدأ من القسم',
    lead: 'كل قسم يجمع الأدوات التي تُستعمل لنوع واحد من الشغل.',
  },
  featured: {
    eyebrow: 'الأدوات',
    title: 'أدوات جاهزة للإيجار',
    lead: 'الأسعار كما هي، والتوافر يُفحص حين تضيف الأداة إلى سلتك.',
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
        text: 'اختر الإيجار بالساعة أو باليوم، والمدة، وطريقة التسليم، فيُؤكَّد حجزك فوراً.',
      },
      {
        key: 'receive',
        title: 'استلم وادفع نقداً',
        text: 'استلم الأدوات من المقر أو بالتوصيل، وادفع المبلغ نقداً عند التسليم.',
      },
      {
        key: 'return',
        title: 'أعِد',
        text: 'أعد الأدوات حين تنتهي مدتك، وتُسترد وديعتك عند الإرجاع السليم.',
      },
    ],
  },
  packages: {
    // Figma «Project bundle» (2026-12-03). The featured package is the first the server lists.
    eyebrow: 'باقات المشاريع الجاهزة',
    title: 'شغل متكامل؟ خدها باقة.',
    lead: 'كل الأدوات اللي تحتاجها للمهمة، في اختيار واحد.',
    featured: (name) => `تعرّف على باقة «${name}» وجهّز مشروعك بسهولة.`,
    seeAll: 'استعرض الباقات',
    note: 'تخضع كل باقة لحالة التوفر والفحص الفني',
  },
  consult: {
    eyebrow: 'قبل أن تحجز',
    title: 'محتار أي أداة تناسب شغلك؟',
    lead: 'اسأل فنّياً قبل أن تحجز: اتصل به أو راسله على واتساب.',
  },
});
