import { paths } from '@/routes/routePaths';

/**
 * Footer copy, from the UI/UX design (2026-12-03). Entries with `to` link to an existing page;
 * the others have no page yet and are shown as plain text until the company provides one.
 * The cities and the support number come from the design and need the company's review.
 */
export const FOOTER_COPY = Object.freeze({
  slogan: 'معدات احترافية. حلول أقرب.',
  about: 'منصتك لتأجير الأدوات والمعدات الهندسية. نجهّز شغلك بثقة، من أول خطوة لآخر مهمة.',
  columns: [
    {
      title: 'اكتشف خان',
      links: [
        { label: 'الأدوات والمعدات', to: paths.tools },
        { label: 'الباقات الجاهزة', to: paths.packages },
        { label: 'كيف تعمل؟', to: { pathname: paths.home, hash: '#home-steps' } },
      ],
    },
    {
      title: 'معلومات تهمك',
      links: [
        { label: 'شروط التأجير' },
        { label: 'سياسة الأمان والتأمين' },
        { label: 'فروع الاستلام والتسليم' },
      ],
    },
    {
      title: 'قريبين من شغلك',
      links: [
        { label: 'دمشق • ريف دمشق • حلب' },
        { label: 'الدعم المباشر' },
        { label: '011 2345678', tel: '0112345678' },
      ],
    },
  ],
  copyright: '© خان لتأجير المعدات والأدوات. جميع الحقوق محفوظة.',
  legal: [{ label: 'الخصوصية' }, { label: 'الشروط والأحكام' }],
});
