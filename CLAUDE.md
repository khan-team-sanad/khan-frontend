# CLAUDE.md — خطة بناء الواجهة الأمامية لمنصة «Khan» وربطها بالخلفية

> **لمن هذا الملف:** لـ Claude Code الذي سينفّذ المشروع، ولمديرة الواجهة الأمامية التي ستتابع التنفيذ مرحلة بمرحلة.
> **الإصدار:** 2.0 · 2026-11-29 · يحل محل الإصدار 1.0 كاملاً.
> **سبب الإصدار:** اعتماد وثيقة فريق الخلفية (قرارات C1 إلى C70) ومخطط ERD الجديد مرجعاً للسلوك، بدلاً من «وثيقة التوصيف 2».
> **موقعه:** جذر المستودع باسم `CLAUDE.md`، فيقرؤه Claude Code تلقائياً في بداية كل جلسة.

---

## 0. التعليمات التشغيلية لـ Claude Code (اقرأها قبل أي شيء)

### 0.1 دورك

أنت مهندس الواجهة الأمامية المنفّذ لمنصة «Khan». تبني الواجهة كاملة على خادم وهمي (MSW) يطابق عقد الـ API، ثم تربطها بالخلفية الحقيقية دون تعديل المكوّنات. تعمل وفق مراحل محددة في القسم 7، ولكل مرحلة بوابة قبول لا تُتجاوز إلا بموافقة صريحة من مديرة المشروع.

### 0.2 ترتيب المرجعيات (الأعلى يحكم عند التعارض)

| الأسبقية | الملف | ماذا يحكم |
| --- | --- | --- |
| 1 | `docs/requirements.md` — وثيقة المتطلبات وتصميم النظام (قرارات C1 إلى C70) | **السلوك والقواعد والحالات.** المرجع الأول |
| 2 | `docs/erd.md` — مخطط قاعدة البيانات | الكيانات والحقول (للـ mappers والخادم الوهمي فقط) |
| 3 | هذا الملف `CLAUDE.md` | ما تبنيه الواجهة، وما يُؤجّل، والمراحل، والتقنيات، والعقد المؤقت للـ API، وسد الفراغات المعتمد (§2.2) |
| 4 | الهوية البصرية 1.1 (ملخّصة في §4) | الألوان والخطوط والأزرار |

**قاعدة الفراغات:** ما لم تذكره `requirements.md` ولم يُذكر في §2.2 أو §2.3 هنا، **لا تبنِه ولا تخترعه.** سجّله سؤالاً مفتوحاً.

### 0.3 القواعد الذهبية للعمل

1. **لا تخترع سلوكاً.** كل شاشة وزر وقاعدة يجب أن يُرجع إلى قرار (Cxx) أو قسم في `requirements.md`، أو إلى بند في §2.2. وعند الغموض **لا تقرر.** سجّله في `docs/OPEN_QUESTIONS.md` بالصيغة في §8.4، وابنِ سلوكاً محايداً قابلاً للتغيير معزولاً في مكان واحد، وأكمل الباقي، ثم أبلغ به في تقرير المرحلة.
2. **لا تحسب أي مبلغ في كود التطبيق.** الإيجار والودائع والحماية ورسوم التوصيل والاستلام وأجر الفني والغرامات والاسترداد والتقريب لأقرب 5 والإجماليات، كلها تحسبها الخلفية (`requirements.md` §2.2 و§4)، والواجهة تعرضها كما هي. الاستثناء الوحيد: محاكاة الخادم داخل `src/mocks/`.
3. **لا تنتقل إلى المرحلة التالية دون موافقة.** في نهاية كل مرحلة: شغّل بوابة الجودة، واكتب تقرير المرحلة، وحدّث `docs/PROGRESS.md`، ثم **توقف** واطلب الموافقة.
4. **لا تبنِ الميزات المؤجلة في §2.4**، حتى لو بدت سهلة.
5. **لا تُضف حزمة غير مدرجة في §3.1** دون أن تسأل وتذكر السبب والبديل.
6. **اعمل بخطوات صغيرة قابلة للتحقق:** مهمة واحدة، ثم اختبارها، ثم إيداع واحد.
7. **اقرأ قبل أن تعدّل.** لا تعدّل ملفاً لم تقرأه في الجلسة نفسها، ولا تعِد كتابة ملف كامل لتغيير جزء منه.
8. **اللغة:** نصوص الواجهة بالعربية الفصحى. الكود والتعليقات وأسماء الملفات والإيداعات بالإنجليزية.
9. **في بداية كل جلسة:** اقرأ `docs/PROGRESS.md` لتعرف أين توقف العمل، ثم `docs/OPEN_QUESTIONS.md` لترى ما حُسم.

---

## 1. النظام في صفحة واحدة

**Khan** منصة ويب عربية (RTL) لتأجير الأدوات بالساعة أو باليوم. يضع الزبون أدوات وباقات في سلة، ويختار نوع الإيجار والموعد وطريقة التسليم والإرجاع، فيُنشأ الحجز **مؤكَّداً فوراً** (C20). الدفع نقدي كامل عند التسليم (C3). الأدمن يسلّم ويستلم ويفحص ويسجل كل حركة نقدية (C21). الشركة تؤجّر أدواتها وأدواتاً يودعها أصحابها لديها (C2).

### 1.1 الأدوار (C10، C68)

| الدور | الرمز المقترح | كيف يدخل | ما يفعله في الواجهة |
| --- | --- | --- | --- |
| الزائر | — | بلا حساب | الكتالوج والباقات وصفحات الأدوات |
| الزبون | `CUSTOMER` | تسجيل برقم الموبايل (C67) | السلة، والحجز، و«حجوزاتي»، والإلغاء خلال المهلة |
| صاحب الأداة | `OWNER` | حساب ينشئه الأدمن (C2) | ما للزبون (C68)، و«أدواتي وأرباحي» (§2.2) |
| الفني | `TECHNICIAN` | حساب ينشئه الأدمن (§2.2) | ما للزبون (C68)، والطلبات المفتوحة، والقبول، و«تم التنفيذ» |
| الأدمن | `ADMIN` | موظف الشركة | كل العمليات والإدارة والإعدادات |
| السائق | — | **ليس مستخدماً** (C10) | الأدمن يدخل اسمه ورقمه نصاً (C58) |

**دور واحد لكل مستخدم** (C68، `User.role`). صاحب الأداة والفني يستعملان ميزات الزبون أيضاً.

### 1.2 دورة حياة الحجز

```
[إرسال السلة] ──► CONFIRMED ──(تأكيد التسليم C5)──► ACTIVE ──(تسجيل الإرجاع)──► RETURNED
                      │
                      ├──(الزبون خلال 15 دقيقة C39، أو الأدمن قبل التسليم)──► CANCELLED
                      └──(الأدمن: عدم حضور C41)──► NO_SHOW  (انظر OQ-05)
```

- `CONFIRMED` و`ACTIVE` تقفلان الأدوات، و`RETURNED` و`CANCELLED` تحرّرانها (C9).
- لا مراجعة ولا رفض (C20). لا تمديد (C37).
- أي إلغاء يلغي طلب الفني المرتبط (C42).

### 1.3 القواعد التي تشكّل الواجهة أكثر من غيرها

| القاعدة | الأثر على الواجهة |
| --- | --- |
| الحجز بموعد بداية ونهاية، والتوافر من تقاطع الفترات مع فاصل ساعتين (C9، C34) | الزبون يختار **موعد البداية** و**المدة**، والخلفية تتحقق من التوافر لكل عنصر |
| حجز مجمّع: سلة بأدوات وباقات، ونوع إيجار وموعد واحد للحجز كله (C6، `Booking`) | السلة على مستوى الواجهة (§5.3)، والموعد والمدة للسلة كلها |
| الأسعار والرسوم من الخلفية وتُعرض قبل الإرسال (§2.2، C52) | شاشة المراجعة تعرض عرض السعر القادم من الخادم سطراً سطراً |
| تفكيك الباقة عند تعذر أداة فيها (C14) | عرض السعر يبيّن للزبون أن الباقة حُسبت أدوات مفردة |
| التأكيد فوري (C20) | بعد الإرسال: «تم تأكيد حجزك» مباشرة، مع رمز الحجز `Booking.code` |
| إلغاء الزبون خلال 15 دقيقة من الإرسال فقط (C39) | زر «إلغاء» بعدّاد تنازلي، يختفي بعد المهلة |
| التسليم والإرجاع لكل أداة على حدة: صورة، وملاحظات، ومستوى ضرر (C23، C69، `Inspection`) | نماذج الأدمن تعمل **لكل سطر أداة** داخل الحجز |
| الاسترداد والغرامة آليان (§2.4، §2.5) | الأدمن يُدخل الوقائع (الوقت، ومستوى الضرر)، والخلفية ترد بالمبالغ، والأدمن يؤكد |
| كل مبلغ نقدي من مضاعفات 5 (C32) | حقول المبالغ في نماذج الأدمن تقبل مضاعفات 5 فقط |
| لا WebSocket ولا إشعارات (§3.3، D1) | قوائم الفني والأدمن تتحدث دورياً (polling) |

---

## 2. النطاق

### 2.1 داخل النطاق

كل ما في `requirements.md`، بما يخص الواجهة: الأقسام 2 و3 و5، والقرارات C1 إلى C70.

### 2.2 سد الفراغات (معتمد: ما لم تذكره وثيقة الخلفية وتحتاجه الواجهة)

هذه البنود مأخوذة من «التوصيف 2» السابق لأن وثيقة الخلفية لا تتعارض معها ولا تغطيها:

| # | البند | المصدر السابق |
| --- | --- | --- |
| G1 | استعادة كلمة السر بكود OTP على الرقم نفسه | FR-C03 |
| G2 | الملف الشخصي: الاسم اختياري، والرقم للقراءة فقط | FR-C04 |
| G3 | الكتالوج: التصفح حسب القسم، والبحث بالاسم | FR-C05 |
| G4 | صفحة الأداة: الصور، وسعر الساعة واليوم، والوديعة، ورسم الحماية، وفيديو الاستخدام الآمن، ورقم الفني للاستشارة (C7) | FR-C06، FR-C07 |
| G5 | رمز QR مطبوع على بطاقة الأداة يفتح فيديو الاستخدام الآمن، ويطبعه الأدمن | FR-C07، FR-A03 |
| G6 | لوحة الفني: الطلبات المفتوحة، وتفاصيل الزيارة بعد القبول، و«زياراتي» | FR-T01 إلى FR-T05 |
| G7 | خصوصية الزبون: الفني لا يرى رقم الزبون ولا عنوانه قبل القبول | NFR-05 |
| G8 | لوحة صاحب الأداة: أدواتي (الحالة وعدد مرات التأجير)، وأرباحي (المستحق `PENDING` والمدفوع `PAID`) | FR-O01، FR-O02 |
| G9 | الأدمن ينشئ حسابات الفنيين | FR-A13 |
| G10 | المتطلبات غير الوظيفية: التجاوب من 360 بكسل للزبون والفني والمالك، ومن 1280 بكسل للأدمن، والأرقام الغربية، والتوقيت `Asia/Damascus`، وحالات التحميل والفراغ والخطأ، والتباين 4.5:1 | NFR-01، NFR-02، NFR-08، NFR-09 |
| G11 | حدود OTP: مدة صلاحية، وحد للمحاولات، وحد للرسائل لكل رقم (الخدمة مدفوعة) | NFR-04 |

### 2.3 خارج النطاق — لا تبنِه

الدفع الإلكتروني، والمحادثة داخل النظام، وحسابات السائقين (C10)، وطلب إيداع الأدوات من الموقع (C2: الأدمن فقط)، وتمديد الحجز (C37)، وجداول الديون (C25)، وحالة السرقة (C26)، وتطبيق الموبايل الأصلي، والوضع الداكن.

### 2.4 مؤجّل بقرار مديرة المشروع (2026-11-29) — لا تبنِه في هذه النسخة

| البند | ملاحظة للتنفيذ |
| --- | --- |
| الحسومات (مدة طويلة ويدوي) | لا حقول ولا أسطر حسم |
| الحجز المؤقت في السلة بعدّاد (15 دقيقة) | السلة بلا حجز مؤقت. التوافر يُفحص عند عرض السعر وعند الإرسال (§2.2 في `requirements.md`) |
| الكماليات المباعة | لا شيء عنها |
| سجل حالات الحجز (الخط الزمني الكامل) | تفاصيل الحجز تعرض الحالة الحالية، والأوقات الموجودة في الحقول فقط (`createdAt`، و`handoverAt`، و`actualReturnTime`، و`cancelledAt`) |
| الإشعارات داخل الموقع (D1) | لا جرس ولا قائمة إشعارات. الفني يعرف أن الطلب أُخذ من رد الخادم ومن تحديث القائمة |
| العناوين المحفوظة | العنوان يُدخل في كل حجز |

صمّم بحيث لا تمنع هذه الميزات لاحقاً (مثلاً: `PriceBreakdown` يعرض أي سطر يرسله الخادم، فيظهر سطر الحسم تلقائياً يوم يُضاف)، لكن لا تبنِ منها شيئاً.

---

## 3. التقنيات والهيكل

### 3.1 الحزم المعتمدة

| الحزمة | الغرض |
| --- | --- |
| `react@18`، `react-dom@18` | الواجهة |
| `vite` | التطوير والبناء |
| `tailwindcss@3.4`، `postcss`، `autoprefixer` | التنسيق، مع الخصائص المنطقية (`ms-`، `me-`، `ps-`، `pe-`، `start-`، `end-`) |
| `react-router-dom@6` | التوجيه وحماية المسارات |
| `@tanstack/react-query@5` | بيانات الخادم |
| `axios` | HTTP عبر عميل واحد |
| `zustand` | حالة الواجهة مع `persist` (الجلسة والسلة ومسودة الحجز) |
| `react-hook-form`، `zod`، `@hookform/resolvers` | النماذج والتحقق. وZod يتحقق من ردود الخادم أيضاً |
| `msw@2` | الخادم الوهمي |
| `react-leaflet`، `leaflet` | خريطة اختيار موقع التوصيل والاستلام (C51)، ومنتقي موقع المقر في أدوات التطوير |
| `dayjs` (مع `utc` و`timezone`) | التواريخ بتوقيت `Asia/Damascus` |
| `browser-image-compression` | ضغط صور التسليم والإرجاع قبل الرفع (C69) |
| `lucide-react` | الأيقونات |
| `framer-motion` | حركات خفيفة عبر `LazyMotion`، مع احترام `prefers-reduced-motion` |
| `@fontsource/cairo` | خط الواجهة مضمّناً |
| `qrcode.react` | رمز QR لبطاقة الأداة (G5). **يحتاج موافقة عند P7** |
| `vitest`، `@testing-library/react`، `@testing-library/user-event`، `jsdom` | الاختبارات |
| `eslint`، `prettier`، `eslint-plugin-react-hooks`، `eslint-plugin-jsx-a11y` | قواعد الكود وإمكانية الوصول |

اللغة JavaScript وJSX، والأنواع موصوفة بمخططات Zod وتعليقات JSDoc.

### 3.2 هيكل المجلدات

```
khan-frontend/
├── CLAUDE.md
├── docs/
│   ├── requirements.md         # المرجع الأول (لا يُعدَّل)
│   ├── erd.md                  # مخطط قاعدة البيانات (لا يُعدَّل)
│   ├── api-contract.md         # العقد المؤقت، يُكتب في P1 ويُراجع مع الخلفية
│   ├── traceability.md         # مصفوفة التتبع: كل قرار ← شاشة ← مكوّن ← اختبار
│   ├── PROGRESS.md             # لوحة متابعة المراحل
│   ├── OPEN_QUESTIONS.md       # الأسئلة المفتوحة وقراراتها
│   └── reports/phase-XX.md     # تقرير كل مرحلة
├── public/                     # favicon، robots.txt، mockServiceWorker.js
├── src/
│   ├── api/
│   │   ├── client.js           # Axios: baseURL، والرمز، و401، وتوحيد الأخطاء
│   │   ├── endpoints.js
│   │   ├── queryKeys.js
│   │   ├── errors.js           # { status, code, message, fields } ورسائل عربية احتياطية
│   │   └── mappers/            # user, category, tool, toolUnit, package, quote, booking, bookingItem, technicianRequest, ownerEarning, payment, settings
│   ├── components/
│   │   ├── ui/                 # Button, IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, Modal, Drawer, Card, Tabs, Pagination, Spinner, Skeleton, Badge, EmptyState, ErrorState, Toast, Countdown, DateTimePicker
│   │   ├── layout/             # Header, Footer, MobileMenu, BottomNav, Sidebar, DashboardHeader, CartIndicator
│   │   ├── common/             # ToolCard, StatusBadge, PriceDisplay, PriceBreakdown, PhotoCapture, ConsultTechnicianButton, ConfirmDialog, ReasonDialog, MoneyInput
│   │   ├── common/media/       # ToolGallery, ImageViewer, VideoPlayer
│   │   ├── home/
│   │   ├── catalog/            # CatalogFilters, CatalogGrid, SearchBar
│   │   ├── tool/               # ToolPricing, SafetyVideoSection, AddToCartButton
│   │   ├── packages/           # PackageCard, PackageGrid, PackageContents
│   │   ├── cart/               # CartItemRow, CartSummary
│   │   ├── checkout/           # CheckoutSteps, ScheduleStep, FulfillmentStep, OptionsStep, ReviewStep, ItemAvailabilityNotice, PackageSplitNotice
│   │   ├── delivery/           # LocationPicker, AddressTextField
│   │   ├── booking/            # BookingSummaryCard, BookingItemsList, CustomerCancelAction
│   │   ├── technician/         # OpenRequestCard, VisitDetails, CompleteVisitButton
│   │   ├── owner/              # OwnerUnitsTable, EarningsTable
│   │   └── admin/              # DashboardSections, BookingActionsPanel, HandoverItemForm, ReturnItemForm, SettlementPreview, DriverForm, CancelBookingDialog, NoShowDialog, TechnicianRequestPanel, AffectedBookingsList, ToolForm, UnitForm, PackageForm, UserForm, BanToggle, OwnerEarningsPayout, TechnicianPayoutForm, PaymentsLedger, SettingsForm, QrLabel
│   ├── config/                 # env.js, appConfig.js, queryClient.js
│   ├── constants/              # roles, bookingStatus, cancelReason, deliveryMethod, returnMethod, rentalType, toolUnitStatus, damageLevel, technicianRequestStatus, earningStatus, paymentType, statusStyles
│   ├── hooks/
│   │   ├── queries/
│   │   ├── mutations/
│   │   └── ui/                 # useDebounce, useMediaQuery, useGeolocation, useCountdown, useServerClock, usePolling
│   ├── layouts/                # MainLayout, AuthLayout, DashboardLayout
│   ├── mocks/                  # browser.js, db.js, handlers/, fixtures/, rules/, dev-panel/
│   ├── pages/                  # public, auth, cart, checkout, account, owner, technician, admin, dev, errors
│   ├── routes/                 # AppRoutes, ProtectedRoute, RoleRoute, routePaths.js
│   ├── schemas/
│   │   ├── forms/
│   │   └── api/
│   ├── services/               # auth, catalog, bookings, technician, owner, admin, media
│   ├── store/                  # authStore, cartStore, uiStore
│   ├── styles/index.css
│   ├── utils/                  # formatPrice, formatDate, formatDuration, compressImage, storage, contactLinks
│   ├── App.jsx
│   └── main.jsx
├── tests/                      # setup.js, renderWithProviders.js, msw-server.js
├── .env.example  .env.development  .env.production
├── .eslintrc.cjs  .prettierrc
├── tailwind.config.js  postcss.config.js
├── vite.config.js  vitest.config.js
└── package.json
```

---

## 4. الهوية البصرية في الكود (دليل الهوية 1.1، الصفحة 13)

### 4.1 `tailwind.config.js` — المرجع الوحيد للألوان والخطوط

```js
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink:    { DEFAULT: '#171C23', muted: '#5C6470' },
        stone:  { DEFAULT: '#F4F2F3', line: '#D9D6D8' },
        teal:   { DEFAULT: '#5F8787', 700: '#456969', 300: '#8DB0B0', 50: '#E3ECEC' },
        orange: { DEFAULT: '#FF9F1B', 700: '#9A5A00' },
        status: {
          available: '#28704D', availableBg: '#DCEFE5',
          rented:    '#456969', rentedBg:    '#E3ECEC',
          danger:    '#B42318', dangerBg:    '#FBE2DF',
        },
      },
      fontFamily: { sans: ['Cairo', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'] },
      fontSize: {
        display: ['40px', { lineHeight: '56px', fontWeight: '800' }],
        heading: ['24px', { lineHeight: '36px', fontWeight: '700' }],
        body:    ['16px', { lineHeight: '28px' }],
        caption: ['13px', { lineHeight: '20px', fontWeight: '600' }],
      },
      borderRadius: { card: '16px', control: '12px' },
    },
  },
};
```

### 4.2 قواعد بصرية إلزامية

- `<html lang="ar" dir="rtl">`، والخصائص المنطقية فقط. يُمنع `ml-` و`mr-` و`pl-` و`pr-` و`left-` و`right-`.
- **البرتقالي للزر الأساسي فقط، والنص عليه `ink` دائماً.** زر برتقالي واحد في كل شاشة، للفعل الذي وُجدت الشاشة لأجله. الأبيض على البرتقالي ممنوع.
- الزر الثانوي `teal-700` بنص أبيض، والزر الهادئ بإطار `stone-line` ونص `ink`.
- النصوص الثانوية `ink-muted`، والروابط `teal-700`. البرتقالي لا يُستعمل نصاً على الفاتح، وعند الحاجة `orange-700`.
- كل شارة حالة تحمل كلمة، ولا يعتمد معناها على اللون وحده.
- الأرقام غربية (0–9) في الأسعار والمواعيد، مع فواصل الآلاف.
- الشعار: تحت 96 بكسل يُستعمل الرمز وحده. الشعار الفرعي «استأجر، استخدم، أعِد» (بالفاصلة العربية والتشكيل) يظهر فقط حين يكون عرض الشعار 200 بكسل أو أكثر.
- **خط الشعار (OT Magnet Arabic) لا يُستعمل في الواجهة أبداً**، فالنسخة المتوفرة تجريبية. الشعار يُستعمل ملف SVG محوّلاً إلى أشكال.

### 4.3 ألوان الحالات (`constants/statusStyles.js`، مصدر واحد)

| فئة اللون | الحالات |
| --- | --- |
| متاحة `status.available` | قطعة `AVAILABLE`، وحجز `RETURNED`، وضرر `NONE`، وربح `PAID` |
| محجوزة `orange` + `ink` | حجز `CONFIRMED`، وطلب فني `OPEN` |
| مؤجّرة `status.rented` | قطعة `RENTED`، وحجز `ACTIVE`، وطلب فني `ACCEPTED` |
| صيانة أو تلف `status.danger` | قطعة `MAINTENANCE` و`LOST`، وحجز `CANCELLED` و`NO_SHOW`، وضرر `MAJOR`، وطلب فني `UNFULFILLED` |

حالات **بلا لون في دليل الهوية**: ضرر `MINOR`، وطلب فني `COMPLETED` و`CANCELLED`، وربح `PENDING`. استعمل لها شارة محايدة (`stone` بإطار `stone-line` ونص `ink`)، وسجّلها في OQ-14.

---

## 5. القواعد الهندسية الثابتة

### 5.1 مسار البيانات

```
Page/Component ─► hooks/queries | hooks/mutations ─► services/*.service.js ─► api/client.js
       ▲                                                                            │
       │                                                       Backend API  أو  MSW handlers
       │                                                                            │
       └──── TanStack Query cache ◄──── api/mappers/* (Zod parse + reshape) ◄────────┘

Component ─► Zustand (authStore | cartStore | uiStore) ─► Component
```

| # | القاعدة | كيف تُفحص |
| --- | --- | --- |
| R1 | المكوّن لا يستورد `axios` ولا `services/`، ويستعمل hook فقط | قاعدة ESLint `no-restricted-imports` |
| R2 | كل رد يمر عبر mapper يبدأ بـ `schema.parse()` قبل أن يصل إلى أي مكوّن | اختبار لكل mapper |
| R3 | لا عمليات حسابية على المبالغ في `src/` خارج `src/mocks/` (ولا جمع للإجمالي، ولا تقريب لأقرب 5) | مراجعة، وفحص `grep` في §8.1 |
| R4 | `src/` لا يستورد من `src/mocks/` إلا `main.jsx` | قاعدة ESLint |
| R5 | TanStack Query لبيانات الخادم، وZustand لحالة الواجهة، والرابط للفلاتر، و`useState` للحالة المحلية. لا تُنسخ بيانات الخادم إلى Zustand | مراجعة |
| R6 | رموز الحالات والأدوار والأسباب من `constants/` فقط، ولا تُكتب نصاً داخل المكوّنات | مراجعة |
| R7 | كل نقطة نهاية لها معالج MSW **قبل** الشاشة التي تستعملها، وبشكل العقد نفسه | قائمة التحقق في كل مرحلة |
| R8 | لكل شاشة حالة تحميل (Skeleton)، وحالة فارغة، وحالة خطأ مع «إعادة المحاولة» | فحص لكل شاشة |
| R9 | لا ألوان مباشرة (hex) داخل المكوّنات | `grep` في §8.1 |
| R10 | إخفاء زر ليس حماية. خطأ الخلفية (403 أو 409 أو 422) يُعرض بوضوح في مكان الفعل نفسه | اختبار |
| R11 | التواريخ تُعرض بتوقيت `Asia/Damascus` عبر `formatDate` فقط | مراجعة |
| R12 | مهلة إلغاء الزبون تُعرض من `cancellableUntil` القادم من الخادم، مع تصحيح فرق الساعة (§5.5)، والخادم هو الحكم | اختبار `useCountdown` |
| R13 | قيم env الخاصة بالخلفية (الفاصل، والسماح، ومهلة الإلغاء، وموقع المقر) لا تُكرر في الواجهة. تأتي من `GET /config/public` إن احتاجت الواجهة عرضها | مراجعة |

### 5.2 الأخطاء

- `api/client.js` يحوّل كل خطأ إلى `{ status, code, message, fields }`.
- `401`: تفريغ `authStore` والانتقال إلى `/login?next=<المسار الحالي>`.
- `403` بالرمز `USER_BANNED`: رسالة «تم إيقاف هذا الحساب» وتسجيل خروج (C43).
- `409` و`422`: رسالة الخادم في مكان الفعل نفسه، لا في Toast عام فقط.
- رموز الأخطاء المتوقعة في `api/errors.js` مع رسالة عربية احتياطية لكل رمز (§6.3).

### 5.3 مخازن Zustand

| المخزن | المحتوى | الحفظ |
| --- | --- | --- |
| `authStore` | `token`، و`user { id, phone, fullName, role }`، و`logout()` | `localStorage` |
| `cartStore` | `items: [{ kind: 'TOOL'│'PACKAGE', id }]` (بلا أسعار)، ومسودة الحجز: `rentalType`، و`startTime`، و`duration`، و`deliveryMethod`، و`returnMethod`، و`location { lat, lng, addressText }`، و`protectionSelected`، و`technicianRequested`، و`currentStep`. **لا يخزّن أي مبلغ.** والسلة هنا لأن الخلفية لا تحفظ سلة (لا `CartItem` في المخطط) | `localStorage` |
| `uiStore` | النوافذ المنبثقة، والقائمة الجانبية، والتنبيهات (Toasts) | لا يُحفظ |

### 5.4 مفاتيح الكاش (`api/queryKeys.js`)

```js
export const qk = {
  me: ['me'],
  configPublic: ['config', 'public'],
  categories: ['categories'],
  tools: (filters) => ['tools', filters],
  tool: (id) => ['tool', id],
  packages: (filters) => ['packages', filters],
  package: (id) => ['package', id],
  quote: (input) => ['quote', input],
  bookings: (filters) => ['bookings', filters],
  booking: (id) => ['booking', id],
  techOpen: ['technician', 'open'],
  techVisits: (scope) => ['technician', 'visits', scope],
  techVisit: (id) => ['technician', 'visit', id],
  ownerUnits: ['owner', 'units'],
  ownerEarnings: ['owner', 'earnings'],
  admin: {
    dashboard: ['admin', 'dashboard'],
    bookings: (f) => ['admin', 'bookings', f],
    booking: (id) => ['admin', 'booking', id],
    tools: (f) => ['admin', 'tools', f],
    tool: (id) => ['admin', 'tool', id],
    packages: ['admin', 'packages'],
    users: (f) => ['admin', 'users', f],
    user: (id) => ['admin', 'user', id],
    techRequests: (f) => ['admin', 'techRequests', f],
    earnings: (f) => ['admin', 'earnings', f],
    payments: (f) => ['admin', 'payments', f],
    settings: ['admin', 'settings'],
  },
};
```

كل mutation تُبطل المفاتيح التي تتأثر بها. مثلاً: إنشاء الحجز يبطل `bookings` و`tools`، وتأكيد التسليم يبطل `admin.booking` و`admin.dashboard` و`admin.tools`.

### 5.5 الوقت والتحديث الدوري

- كل رد من الخادم يحمل `serverTime` (ISO). `useServerClock` يحسب الفرق `offset = serverTime − Date.now()`.
- `useCountdown(cancellableUntil)` = `cancellableUntil − (Date.now() + offset)`، ويتحدث كل ثانية. عند الصفر يُبطل `booking` ويختفي زر الإلغاء.
- منتقي الموعد يعرض الأوقات بتوقيت دمشق، ويرسلها ISO مع المنطقة الزمنية.
- `usePolling` بقيم من `appConfig.js`: الطلبات المفتوحة للفني، ولوحة الأدمن. القيمة المقترحة 30 ثانية، وتُراجع في P9.

### 5.6 إمكانية الوصول والتجاوب

- شاشات الزبون والفني والمالك من عرض 360 بكسل، ولوحة الأدمن من 1280 بكسل. لا تمرير أفقي إلا داخل الجداول.
- كل عنصر تفاعلي يصل إليه التنقل بلوحة المفاتيح، مع إطار تركيز ظاهر.
- النماذج: `label` لكل حقل، وأخطاء التحقق مقروءة لقارئ الشاشة (`aria-describedby`).
- النوافذ المنبثقة تحبس التركيز وتُغلق بـ Esc.
- عدّاد مهلة الإلغاء يُعلن لقارئ الشاشة عند الدقيقة الأخيرة وعند الانتهاء فقط.

---

## 6. عقد الـ API المؤقت

> **تنبيه:** وثيقة الخلفية لا تحدد نقاط النهاية. هذا العقد **مقترح من الواجهة** لتشغيل MSW، ويُكتب تفصيلاً في `docs/api-contract.md` خلال P1، ثم يُرسل لفريق الخلفية للمراجعة. **الأسماء والأشكال النهائية يحددها فريق الخلفية.** عند الاختلاف يتغير الـ mapper والمعالج الوهمي فقط، ولا تتغير المكوّنات.

### 6.1 الاصطلاحات

- البادئة `/api/v1`. التنسيق JSON. التاريخ والوقت ISO 8601 مع المنطقة الزمنية.
- المصادقة: `Authorization: Bearer <token>`.
- المبالغ أعداد صحيحة. السطور قد تحمل قيمها الدقيقة، والمبالغ النقدية للدفع مقرّبة لأقرب 5 (C33). **الخادم يرسل الاثنين، والواجهة تعرض ما يرسله.**
- القوائم: `{ items: [], page, pageSize, total }`.
- كل رد يحمل `serverTime`، في الجسم أو في ترويسة `X-Server-Time` (OQ-15).
- الخطأ: `{ code, message, fields? }`.
- قيم الـ enum بالأحرف الكبيرة كما في `requirements.md` (`CONFIRMED`، `PICKUP`، `COLLECTION`، …).

### 6.2 نقاط النهاية

**المصادقة والحساب (C67، G1، G2، G11)**

| الطريقة | المسار | الجسم | الرد |
| --- | --- | --- | --- |
| POST | `/auth/otp/request` | `{ phone, purpose: 'REGISTER'│'RESET' }` | `204` |
| POST | `/auth/otp/verify` | `{ phone, code, purpose }` | `{ otpToken }` |
| POST | `/auth/register` | `{ otpToken, password, fullName? }` | `{ token, user }` |
| POST | `/auth/login` | `{ phone, password }` | `{ token, user }` أو `403 USER_BANNED` |
| POST | `/auth/password/reset` | `{ otpToken, password }` | `204` |
| GET / PATCH | `/me` | `{ fullName? }` | `user` |

**الكتالوج (G3، G4، C7)**

| الطريقة | المسار | المعاملات | الرد |
| --- | --- | --- | --- |
| GET | `/config/public` | — | `{ customerCancelWindowMinutes, hq: { lat, lng, addressText } }` |
| GET | `/categories` | — | `[{ id, name, description }]` |
| GET | `/tools` | `q, categoryId, page` | قائمة `ToolCard = { id, name, categoryId, primaryImageUrl, hourlyPrice, dailyPrice }` (الأدوات `isActive` فقط) |
| GET | `/tools/:id` | — | `ToolDetails = ToolCard + { description, images[], depositAmount, protectionFee, safetyVideoUrl, consultPhone? }` |
| GET | `/packages`، `/packages/:id` | — | `{ id, name, description, imageUrl, hourlyPrice, dailyPrice, tools: [{ id, name }] }` |

`consultPhone` هو «رقم الفني المعتمد» (C7). مصدره غير محدد في المخطط (OQ-08).

**التوافر وعرض السعر والحجز (C6، C9، C11، C14، C20، C34، C39، C46 إلى C52)**

| الطريقة | المسار | الجسم | الرد |
| --- | --- | --- | --- |
| POST | `/bookings/quote` | `CheckoutInput` | `Quote` |
| POST | `/bookings` | `CheckoutInput` | `Booking` بحالة `CONFIRMED`، أو `409 ITEM_UNAVAILABLE` |
| GET | `/bookings` | `scope: CURRENT│PAST` | قائمة `BookingSummary` |
| GET | `/bookings/:id` | — | `Booking` |
| POST | `/bookings/:id/cancel` | — | `Booking` أو `422 CANCEL_WINDOW_EXPIRED` |

```
CheckoutInput = {
  items: [{ kind: 'TOOL' | 'PACKAGE', id }],
  rentalType: 'HOUR' | 'DAY',
  startTime: ISO, duration: int ≥ 1,           // endTime يحسبه الخادم
  deliveryMethod: 'PICKUP' | 'DELIVERY',
  returnMethod: 'SELF' | 'COLLECTION',
  location?: { lat, lng, addressText },         // إلزامي مع DELIVERY أو COLLECTION (C51)
  protectionSelected: bool,                     // انظر OQ-09
  technicianRequested: bool
}

Quote = {
  startTime, endTime,
  items: [{
    kind, refId, name, available: bool,
    fromPackageId?, splitFromPackage?: bool,    // C14
    rent, deposit, protectionFee
  }],
  packages: [{ id, name, price, split: bool }],
  delivery?: { distanceKm, deliveryAmount, collectionAmount },
  technicianFee?,
  totals: { rent, deposits, protection, delivery, technician, grandTotal },
  payableAtHandover                              // مقرّب لأقرب 5 (C33)
}
```

`Booking = { id, code, status, rentalType, startTime, endTime, deliveryMethod, returnMethod, delivery?: { addressText, lat, lng, deliveryAmount, collectionAmount, driverName?, driverPhone? }, items: BookingItem[], packages[], technicianRequest?: { status }, totals, payableAtHandover, cancellableUntil?, canCancel, cancelReason?, cancelledAt?, createdAt }`

`BookingItem = { id, toolId, toolName, unitCode?, fromPackageId?, priceAtBooking, depositAmountAtBooking, protectionFeeAtBooking, handoverAt?, actualReturnTime?, damageLevel?, lateFee?, depositRefund? }`

**الفني (C1، C16 إلى C18، C68، G6، G7)**

| الطريقة | المسار | الرد |
| --- | --- | --- |
| GET | `/technician/requests/open` | طلبات `OPEN` **بلا** رقم الزبون وعنوانه |
| POST | `/technician/requests/:id/accept` | `Visit`، أو `409 REQUEST_ALREADY_TAKEN`، أو `422 OWN_BOOKING` (C68) |
| GET | `/technician/visits?scope=UPCOMING│PAST` | قائمة |
| GET | `/technician/visits/:id` | `{ bookingCode, address, lat, lng, startTime, tools[], customerPhone, status }` |
| POST | `/technician/visits/:id/complete` | `Visit` بحالة `COMPLETED` |

**صاحب الأداة (G8، C59، C62)**

| الطريقة | المسار | الرد |
| --- | --- | --- |
| GET | `/owner/units` | `[{ unitId, code, toolName, status, rentalsCount }]` |
| GET | `/owner/earnings` | `{ pendingTotal, items: [{ id, bookingCode, toolName, amount, status, paidAt? }] }` |

**الأدمن**

| الطريقة | المسار | الغرض | المرجع |
| --- | --- | --- | --- |
| GET | `/admin/dashboard` | `{ todayHandovers[], todayReturns[], overdue[], endingSoon[], affectedBookings[], unfulfilledTechRequests[] }` | C28، C29، C17، C38 |
| GET | `/admin/bookings`، `/admin/bookings/:id` | القائمة بفلاتر (الحالة، والتاريخ، والرمز، والهاتف)، والتفاصيل كاملة | — |
| PUT | `/admin/bookings/:id/driver` | `{ driverName, driverPhone }` | C58 |
| POST | `/admin/bookings/:id/handover/preview` | `{ items: [{ bookingItemId, unitId? }] }` ← المبالغ المطلوبة وحركات Payment التي ستُنشأ | C3، C21 |
| POST | `/admin/bookings/:id/handover` | `{ items: [{ bookingItemId, unitId?, imageId, notes? }], cashReceived }` ← `ACTIVE` | C5، C62، C69 |
| POST | `/admin/bookings/:id/return/preview` | `{ items: [{ bookingItemId, actualReturnTime, damageLevel }] }` ← الغرامة والاسترداد لكل سطر | §2.4، §2.5 |
| POST | `/admin/bookings/:id/return` | `{ items: [{ bookingItemId, actualReturnTime, damageLevel, imageId, notes? }], lateFeeCollected, depositRefunded }` ← `RETURNED` | C23، C36، C53، C56 |
| POST | `/admin/bookings/:id/cancel` | `{ reason: 'TOOL_UNAVAILABLE'│'DELIVERY_NOT_POSSIBLE'│'CUSTOMER_REQUEST' }` | C41، C45 |
| POST | `/admin/bookings/:id/no-show` | — | C40، C41 |
| GET | `/admin/technician-requests` | بفلتر الحالة، ومنها `UNFULFILLED` المحسوبة | C17 |
| POST | `/admin/technician-requests/:id/payout` | تسجيل `TECHNICIAN_PAYOUT` (المبلغ من الخادم) | C22، C64 |
| CRUD | `/admin/tools`، `/admin/tools/:id/images` | الموديل: الاسم، والوصف، والقسم، والأسعار، والوديعة، والحماية، والفيديو، وأجر الفني، والتفعيل | C2، C19 |
| CRUD | `/admin/tools/:id/units`، `/admin/units/:id` | القطع: الكود، والحالة، والمالك، ونسبته | C2، C25، C38 |
| GET | `/admin/units/:id/affected-bookings` | الحجوزات المستقبلية المتأثرة عند `MAINTENANCE` أو `LOST` | C38 |
| CRUD | `/admin/packages` | الباقات، أو `422 PACKAGE_OWNER_TOOL` (C12) | C11، C12 |
| CRUD | `/admin/categories` | الأقسام | — |
| GET / POST | `/admin/users`، `/admin/users/:id` | القائمة بالدور، وإنشاء مالك أو فني، والتفاصيل مع عداد عدم الحضور | C2، C40، G9 |
| PUT | `/admin/users/:id/ban` | `{ isBanned }` | C43 |
| GET / POST | `/admin/owner-earnings?ownerId&status`، `/admin/owner-earnings/payout` | `{ earningIds[] }` ← `PAID` و`OWNER_PAYOUT` | C59 |
| GET | `/admin/payments?from&to&type` | سجل الحركات النقدية | C21 |
| GET / PUT | `/admin/settings` | `technicianCommissionRate`، و`pricePerKm`، و`minimumDeliveryFee` | C65، C66 |
| POST | `/media` | رفع صورة (multipart) ← `{ id, url }` | C69 |

### 6.3 رموز الأخطاء

| الرمز | HTTP | متى | المرجع |
| --- | --- | --- | --- |
| `VALIDATION_ERROR` | 422 | حقول غير صالحة، مع `fields` | — |
| `UNAUTHORIZED` | 401 | رمز غائب أو منتهٍ | — |
| `FORBIDDEN` | 403 | الدور لا يسمح | — |
| `USER_BANNED` | 403 | مستخدم محظور يدخل أو يحجز | C43 |
| `PHONE_ALREADY_REGISTERED` | 409 | تسجيل برقم موجود | C67 |
| `INVALID_CREDENTIALS` | 401 | رقم أو كلمة سر خاطئة | — |
| `OTP_INVALID` · `OTP_EXPIRED` · `OTP_ATTEMPTS_EXCEEDED` · `OTP_RATE_LIMITED` | 422 · 422 · 429 · 429 | كود التحقق | G11 |
| `ITEM_UNAVAILABLE` | 409 | أداة غير متاحة في الفترة (مع الفاصل) أو أُخذت لحظة الإرسال | C9، C34 |
| `INVALID_SCHEDULE` | 422 | موعد في الماضي أو مدة غير صالحة | — |
| `LOCATION_REQUIRED` | 422 | توصيل أو استلام بلا إحداثيات | C51 |
| `CANCEL_WINDOW_EXPIRED` | 422 | إلغاء الزبون بعد 15 دقيقة | C39 |
| `INVALID_STATE` | 422 | فعل لا يناسب حالة الحجز (تسليم حجز ملغى، أو عدم حضور لحجز `ACTIVE`…) | C9، C41 |
| `AMOUNT_NOT_MULTIPLE_OF_5` | 422 | مبلغ نقدي ليس من مضاعفات 5 | C32 |
| `REFUND_EXCEEDS_DEPOSIT` | 422 | استرداد أكبر من الوديعة المحصّلة | C21 |
| `PACKAGE_OWNER_TOOL` | 422 | باقة فيها أداة مالك | C12 |
| `REQUEST_ALREADY_TAKEN` | 409 | فني ثانٍ يقبل الطلب | C1 |
| `OWN_BOOKING` | 422 | فني يقبل طلباً لحجز أنشأه | C68 |
| `ALREADY_PAID` | 409 | صرف أرباح مدفوعة | C59 |

---

## 7. المراحل

### 7.0 نظرة عامة

| المرحلة | الاسم | الناتج الأساسي |
| --- | --- | --- |
| P0 | التهيئة والتوثيق | المستودع، وملفات المتابعة، ومصفوفة التتبع، والأسئلة المفتوحة |
| P1 | الأساس التقني | الهيكل، والهوية، والعميل، وMSW، ومكتبة المكوّنات، والعقد المؤقت |
| P2 | المصادقة والحساب | التسجيل بـ OTP، والدخول، والاستعادة، والملف الشخصي، والحظر، وحماية المسارات |
| P3 | الاكتشاف | الرئيسية، والكتالوج، وصفحة الأداة، والباقات، والاستشارة |
| P4 | السلة وإتمام الحجز | السلة، والموعد، والتسليم والإرجاع، والخريطة، والخيارات، وعرض السعر، والإرسال |
| P5 | حجوزاتي | القائمة، والتفاصيل، والإلغاء خلال 15 دقيقة |
| P6 | الأدمن — العمليات | لوحة اليوم، والحجوزات، والسائق، والتسليم، والإرجاع والتسوية، والإلغاء، وعدم الحضور، وطلبات الفني |
| P7 | الأدمن — الإدارة | الأدوات والقطع والصيانة والفقدان، والباقات، والأقسام، والمستخدمون والحظر، والأمانة والصرف، وسجل الدفعات، والإعدادات، وQR |
| P8 | الفني وصاحب الأداة | لوحتا الفني وصاحب الأداة |
| P9 | التصليب والجودة | إمكانية الوصول، والتجاوب، والأداء، والاختبارات، وتشغيل كل معايير القبول على MSW |
| P10 | الربط بالخلفية | مطابقة العقد، وتعديل الـ mappers، والتحويل التدريجي إلى الخادم |
| P11 | التجهيز للإطلاق | بناء الإنتاج، والإعدادات، والفحص النهائي، والتسليم |

كل مرحلة تعتمد على التي قبلها. يجوز العمل على P8 بالتوازي مع P7 فقط بعد موافقة صريحة.

**معايير القبول** في كل مرحلة مكتوبة اختبارات قابلة للتنفيذ، ومربوطة بقرارات `requirements.md`. كل معيار يُسجل في تقرير المرحلة: نجح، أو فشل، أو معلّق على سؤال.

---

### P0 — التهيئة والتوثيق

| # | المهمة |
| --- | --- |
| P0.1 | تهيئة git، والفرع `main`، وفرع العمل `phase/p0-setup` |
| P0.2 | التأكد من وجود `docs/requirements.md` و`docs/erd.md` وعدم تعديلهما |
| P0.3 | إنشاء `docs/PROGRESS.md` من القالب في §8.2 |
| P0.4 | إنشاء `docs/OPEN_QUESTIONS.md` بالأسئلة الموروثة في §8.5 |
| P0.5 | `docs/traceability.md`: جدول بكل قرار من C1 إلى C70 وD1، وبنود G1 إلى G11، وأمامه: هل يخص الواجهة؟ والمرحلة، والشاشة، والمكوّن، ومعيار القبول. القرارات التي تخص الخلفية وحدها تُعلّم «خلفية فقط» مع السبب |
| P0.6 | تسجيل أي غموض جديد في `OPEN_QUESTIONS.md` |

**القبول:** كل قرار له سطر في مصفوفة التتبع.
**البوابة:** مراجعة مديرة المشروع لمصفوفة التتبع والأسئلة المفتوحة.

---

### P1 — الأساس التقني

| # | المهمة |
| --- | --- |
| P1.1 | مشروع Vite وReact، وتثبيت حزم §3.1 (عدا `qrcode.react`) |
| P1.2 | `tailwind.config.js` حرفياً من §4.1، و`styles/index.css` (طبقات Tailwind، وCairo بأوزان 400 و600 و700 و800، وأنماط التركيز)، و`index.html` بـ `lang="ar" dir="rtl"` |
| P1.3 | ESLint وPrettier مع القاعدتين R1 وR4، ومنع خصائص الاتجاه الفيزيائية، و`jsx-a11y` |
| P1.4 | Vitest وTesting Library: `tests/setup.js`، و`tests/msw-server.js`، و`tests/renderWithProviders.js` |
| P1.5 | `config/env.js` بتحقق Zod من `VITE_API_BASE_URL` و`VITE_USE_MOCKS` و`VITE_MAP_TILES_URL`. و`appConfig.js` (`Asia/Damascus`، والعملة، وحدود الصور، وفترات التحديث). و`queryClient.js` |
| P1.6 | `api/client.js` و`errors.js` و`endpoints.js` و`queryKeys.js` وفق §5.2 و§5.4 و§6 |
| P1.7 | `constants/` كاملة: الرموز من §6 و`requirements.md`، والأسماء العربية من §9 (مقترحة حتى يحسم OQ-13)، والألوان من §4.3 |
| P1.8 | `utils/`: `formatPrice` (أرقام غربية، وفواصل آلاف، والعملة، دون أي حساب ولا تقريب)، و`formatDate`، و`formatDuration`، و`storage`، و`contactLinks` (`tel:` و`https://wa.me/`) مع اختبارات |
| P1.9 | MSW: `mocks/browser.js`، و`mocks/db.js`، و`fixtures/` (§7.12)، و`rules/` |
| P1.10 | `main.jsx` و`App.jsx` (QueryClientProvider، وRouterProvider، وError Boundary عام، ومنطقة التنبيهات) |
| P1.11 | `routes/routePaths.js` وفق §7.13، و`AppRoutes.jsx` بتحميل كسول للوحات، و`ProtectedRoute`، و`RoleRoute` (ميزات الزبون مسموحة لـ `CUSTOMER` و`OWNER` و`TECHNICIAN`، حسب C68)، وصفحتا 404 و403 |
| P1.12 | الـ Layouts الثلاثة. `DashboardLayout` واحد تأتي قائمته من إعداد الدور |
| P1.13 | مكتبة `components/ui/` كاملة، وكل مكوّن بحالاته. و`/dev/ui` صفحة عرض داخلية في التطوير فقط |
| P1.14 | `StatusBadge` و`PriceDisplay` و`PriceBreakdown` و`MoneyInput` (يقبل مضاعفات 5 فقط، C32) مع اختبارات |
| P1.15 | `docs/api-contract.md`: العقد في §6 مفصّلاً بأمثلة JSON لكل طلب ورد وخطأ، ومخطط Zod مقابل في `schemas/api/` |

**القبول:**
- `npm run lint` و`npm test` و`npm run build` تنجح.
- تغيير `VITE_USE_MOCKS` إلى `false` لا يتطلب تعديل أي ملف آخر.
- فحوص §8.1 فارغة.
- `MoneyInput` يرفض 27 ويقبل 25.

**البوابة:** مراجعة `/dev/ui` بصرياً مقابل دليل الهوية، ثم **إرسال `api-contract.md` لفريق الخلفية** وتسجيل ذلك في PROGRESS.

---

### P2 — المصادقة والحساب

**المراجع:** C43، C67، C68، G1، G2، G11.

| # | المهمة |
| --- | --- |
| P2.1 | معالجات MSW للمصادقة و`/me`، مع أخطاء §6.3، ومحاكاة صلاحية الكود وحدود المحاولات والرسائل |
| P2.2 | `authStore`، و`useMe`، وmutations المصادقة |
| P2.3 | `schemas/forms/auth.js`: رقم سوري `^09\d{8}$`، وكلمة السر وكود OTP بقواعد معزولة في ثوابت حتى يحسم OQ-03 |
| P2.4 | التسجيل: `/register` (الرقم) ← `/register/verify` (الكود، مع عدّاد «إعادة الإرسال») ← `/register/password` |
| P2.5 | `/login` مع `?next=` |
| P2.6 | `/forgot-password` بالمسار نفسه بغرض `RESET` (G1) |
| P2.7 | `/account/profile`: الرقم للقراءة فقط، والاسم اختياري |
| P2.8 | سلوك 401 و`USER_BANNED` في `client.js` |
| P2.9 | اختبارات النماذج، والأخطاء، وإعادة التوجيه، و`RoleRoute` |

**معايير القبول:**
1. رقم جديد ← كود ← كلمة سر ← دخول مباشر بدور `CUSTOMER`.
2. الرقم المسجل يُرفض بـ `PHONE_ALREADY_REGISTERED`، ويُعرض رابط «تسجيل الدخول».
3. كود خاطئ، ثم منتهٍ، ثم تجاوز المحاولات، ثم تجاوز حد الرسائل: لكل حالة رسالتها.
4. الدخول برقم وكلمة سر دون كود.
5. استعادة كلمة السر تغيّرها، والقديمة لا تعمل.
6. مستخدم `isBanned` لا يدخل (C43)، ويُخرج فوراً إن حُظر أثناء جلسته عند أول طلب.
7. صاحب الأداة والفني يصلان إلى صفحات الزبون (C68)، والزبون لا يصل إلى `/admin` أو `/technician` أو `/owner` (صفحة 403).

---

### P3 — الاكتشاف

**المراجع:** C7، C12، G3، G4، G10.

| # | المهمة |
| --- | --- |
| P3.1 | معالجات `/config/public` و`/categories` و`/tools` و`/tools/:id` و`/packages` |
| P3.2 | الرئيسية: Hero بالشعار والشعار الفرعي، والأقسام، والأدوات، والباقات، و«كيف يعمل» (اختر ← احجز ← استلم وادفع نقداً ← أعِد). النصوص التسويقية `TODO(copy)` مسجّلة في OQ-16 |
| P3.3 | `/tools`: البحث والقسم في الرابط (`useSearchParams`)، و`ToolCard`، والتصفح بالصفحات. **لا شارة توافر على البطاقة**: التوافر يتوقف على الموعد ويُفحص في الحجز (C9) |
| P3.4 | `/tools/:id`: المعرض (الصورة الأساسية أولاً `isPrimary`)، وسعر الساعة واليوم، والوديعة بعبارة «تُسترد عند الإرجاع السليم»، ورسم الحماية مع شرح ما تغطيه (C23: الضرر البسيط فقط)، وفيديو الاستخدام الآمن، و`ConsultTechnicianButton`، و«أضف إلى السلة» |
| P3.5 | `/tools/:id/safety`: الصفحة التي يفتحها QR مباشرة على الفيديو (G5) |
| P3.6 | `ConsultTechnicianButton`: اتصال أو واتساب على `consultPhone`، ويختفي إن لم يرسله الخادم (C7، OQ-08) |
| P3.7 | `/packages` و`/packages/:id`: الأدوات المكوّنة والسعر |
| P3.8 | «أضف إلى السلة» متاح للزائر أيضاً (السلة محلية)، والدخول يُطلب عند متابعة الحجز |
| P3.9 | Skeleton وفراغ وخطأ لكل قائمة |

**معايير القبول:**
1. البحث والقسم يبقيان بعد التحديث وزر الرجوع.
2. الأداة غير المفعّلة (`isActive = false`) لا تظهر.
3. صفحة الأداة تعرض كل حقول G4 من الخادم كما هي.
4. زر الاستشارة يفتح `tel:` على الهاتف و`wa.me` على الحاسوب.
5. حالات التحميل والفراغ والخطأ تظهر (بمفتاح فشل الشبكة في `/dev/mock`).

---

### P4 — السلة وإتمام الحجز

**المراجع:** C3، C6، C9، C11، C14، C15، C20، C24، C34، C46 إلى C52، C63.

| # | المهمة |
| --- | --- |
| P4.1 | معالجات `/bookings/quote` و`/bookings`، وقواعد التوافر والفاصل والتفكيك والرسوم في `mocks/rules/` |
| P4.2 | `cartStore` (§5.3)، و`CartIndicator` بعدد العناصر في الترويسة |
| P4.3 | `/cart`: أداة أو باقة لكل صف، والحذف، والانتقال إلى «متابعة الحجز» (يطلب الدخول إن لزم ثم يعود) |
| P4.4 | `/checkout` من أربع خطوات تحفظ حالتها في `cartStore`: |
| | ① **الموعد:** نوع الإيجار (ساعة أو يوم)، وموعد البداية (تاريخ ووقت، لا في الماضي)، والمدة (عدد صحيح ≥ 1). يُعرض موعد النهاية كما يرسله الخادم في عرض السعر |
| | ② **التسليم والإرجاع:** `PICKUP` أو `DELIVERY`، و`SELF` أو `COLLECTION` (التوليفات الأربع، C50). عند `DELIVERY` أو `COLLECTION`: `LocationPicker` (خريطة، ودبوس قابل للسحب، و«موقعي الحالي»، ومركز ابتدائي على المقر من `/config/public`)، ووصف العنوان. عنوان واحد للتوصيل والاستلام (C51) |
| | ③ **الخيارات:** الحماية مع شرح دقيق (تغطي الضرر البسيط فقط، وغير مستردة، C23، C63)، و«أضف فني» |
| | ④ **المراجعة:** `PriceBreakdown` من `Quote` كما هو: سطور الأدوات والباقات، والودائع منفصلة، والحماية، والتوصيل، والاستلام، وأجر الفني، والإجمالي، و«المبلغ المطلوب نقداً عند التسليم» (`payableAtHandover`). وزر «تأكيد الحجز» |
| P4.5 | `useBookingQuote`: يُطلب عند تغيّر أي مدخل مؤثر، بتأخير 400 ملّي ثانية وإلغاء الطلب السابق. أثناء التحميل تبقى الأرقام القديمة باهتة، ولا أرقام محسوبة محلياً |
| P4.6 | `ItemAvailabilityNotice`: العناصر `available = false` تظهر بوضوح، مع «حذف من السلة» أو «تغيير الموعد». زر التأكيد معطّل ما دام فيها عنصر غير متاح |
| P4.7 | `PackageSplitNotice`: إن رجعت باقة `split = true`، تُعرض رسالة تشرح أن إحدى أدواتها غير متاحة، فحُسبت المتاحة منها منفردة بأسعارها العادية (C14) |
| P4.8 | الإرسال `POST /bookings`. عند النجاح تُفرّغ السلة، ويُبطل `bookings` و`tools`، والانتقال إلى `/booking/:id/confirmed`. عند `ITEM_UNAVAILABLE`: العودة إلى المراجعة مع إعادة طلب العرض |
| P4.9 | `/booking/:id/confirmed`: «تم تأكيد حجزك» مع الرمز (`code`)، والموعد، والمبلغ المطلوب نقداً عند التسليم، وعدّاد مهلة الإلغاء، ورابط «حجوزاتي» |
| P4.10 | اختبارات الخطوات، واستعادة المسودة بعد التحديث، وعرض العرض كما هو، والتوليفات الأربع |

**معايير القبول:**
1. السلة تضم أدوات وباقات معاً، وتبقى بعد إغلاق المتصفح (C6).
2. الإحداثيات تُطلب فقط مع `DELIVERY` أو `COLLECTION` (C51)، والرسوم تظهر **قبل** الإرسال (C52).
3. التوليفات الأربع ترسل القيم الصحيحة (C50).
4. أداة محجوزة في الفترة (أو ضمن ساعتي الفاصل) تظهر «غير متاحة» في المراجعة (C34).
5. باقة تعذرت إحدى أدواتها تظهر مفككة مع الشرح (C14).
6. الواجهة لا تحسب أي رقم: تغيير قيمة في الخادم الوهمي يغيّر المعروض حرفياً.
7. الحجز ينشأ `CONFIRMED` مباشرة (C20).
8. زبونان يرسلان الأداة نفسها للفترة نفسها معاً (عبر `/dev/mock`): واحد ينجح، والثاني يرى `ITEM_UNAVAILABLE` (C9).

---

### P5 — حجوزاتي

**المراجع:** C37، C39، C42.

| # | المهمة |
| --- | --- |
| P5.1 | `/account/bookings`: تبويبا «الحالية» و«السابقة» (في الرابط)، وبطاقة لكل حجز: الرمز، والحالة، والموعد |
| P5.2 | `/account/bookings/:id`: الحالة، والموعد، والتسليم والإرجاع، واسم السائق ورقمه إن وُجدا (OQ-12)، والعناصر، و`PriceBreakdown`، وبعد الإرجاع لكل أداة: وقت الإرجاع، ومستوى الضرر، والغرامة، والوديعة المستردة، وعند الإلغاء: السبب ووقته |
| P5.3 | `CustomerCancelAction`: يظهر فقط مع `canCancel`، بعدّاد حتى `cancellableUntil`، ويطلب تأكيداً (C39) |
| P5.4 | بعد الإلغاء: الحالة `CANCELLED`، وسبب «طلب الزبون»، وطلب الفني (إن وُجد) ملغى (C42) |

**معايير القبول:**
1. زر الإلغاء يظهر خلال 15 دقيقة من الإرسال فقط، ويختفي عند انتهاء العداد دون تحديث الصفحة.
2. محاولة الإلغاء بعد المهلة عبر الـ API مباشرة تعرض `CANCEL_WINDOW_EXPIRED`.
3. لا زر «تمديد» في أي مكان (C37).

---

### P6 — لوحة الأدمن: العمليات اليومية

**المراجع:** C3، C5، C9، C13، C17، C21، C23، C28، C29، C30، C31، C35، C36، C38، C40، C41، C42، C45، C53 إلى C58، C62، C69.

| # | المهمة |
| --- | --- |
| P6.1 | `/admin` (لوحة اليوم): تسليمات اليوم، وإرجاعات اليوم، والمتأخرة، والتي تنتهي قريباً (للاتصال، C29)، والحجوزات المتأثرة (C28، C38)، وطلبات الفني غير المنفذة (C17). تحديث دوري |
| P6.2 | `/admin/bookings`: جدول بفلاتر الحالة والتاريخ والرمز والهاتف (في الرابط) |
| P6.3 | `/admin/bookings/:id`: التفاصيل كاملة، و`BookingActionsPanel` **يعرض فقط الأفعال المسموحة من الحالة الحالية** (`constants/bookingStatus.js`) |
| P6.4 | `DriverForm`: اسم السائق ورقمه نصاً (C58)، ويظهر مع `DELIVERY` أو `COLLECTION` |
| P6.5 | **التسليم:** `HandoverItemForm` لكل سطر أداة: صورة التسليم (`PhotoCapture`: التقاط، وضغط، ومعاينة، ورفع، C69)، وملاحظات، واختيار القطعة إن طلبها الخادم (OQ-01). ثم `SettlementPreview` من `handover/preview`: المبلغ المطلوب وحركات Payment، ثم تأكيد «استلمت المبلغ» ← `ACTIVE` |
| P6.6 | **الإرجاع:** `ReturnItemForm` لكل سطر: وقت الإرجاع الفعلي (افتراضياً الآن، وقابل للتعديل لوقت أبكر في `COLLECTION`، C53، C56)، وصورة الإرجاع، وملاحظات، ومستوى الضرر `NONE`/`MINOR`/`MAJOR` (C23). ثم `SettlementPreview` من `return/preview`: الغرامة والاسترداد لكل سطر **كما حسبهما الخادم**. ثم تأكيد «قبضت الغرامة وأعدت الوديعة» ← `RETURNED` |
| P6.7 | `CancelBookingDialog`: سبب من القائمة (C41، C45)، ومتاح قبل التسليم فقط |
| P6.8 | `NoShowDialog`: لحجز `CONFIRMED` فقط (C41) |
| P6.9 | `TechnicianRequestPanel` في تفاصيل الحجز: حالة الطلب، والفني إن قبل. لا تعيين يدوي (C1) |
| P6.10 | `/admin/technician-requests`: قائمة بفلتر الحالة، و`UNFULFILLED` بلون التلف، وتسجيل صرف مستحق الفني للمكتملة (C64) |
| P6.11 | الخادم الوهمي يطبق انتقالات §1.2، ويرفض غيرها بـ `INVALID_STATE` |

**معايير القبول:**
1. التسليم يتطلب صورة لكل أداة (C69). بعد التأكيد الحجز `ACTIVE` والقطع `RENTED` (C5).
2. الأرقام في المعاينة مطابقة لما يرسله الخادم، ولا حقل لإدخال مبلغ الاسترداد يدوياً (§2.4).
3. معاينة الإرجاع على بيانات `requirements.md` §2.5 (يومي 240): تأخر 10 دقائق ← 0، و20 دقيقة ← 10، وساعة و20 دقيقة ← 20، و24 ساعة ← 240.
4. ضرر `MINOR` مع حماية ← استرداد كامل، و`MINOR` بلا حماية ← صفر، و`MAJOR` ← صفر (C23).
5. باقة بثلاث أدوات، تلفت واحدة ← تُحتجز وديعتها فقط (C13).
6. `COLLECTION`: إدخال وقت أبكر من الآن ممكن (C56).
7. الإلغاء يحوّل طلب الفني إلى `CANCELLED` (C42). وعدم الحضور يحرر الأدوات ويزيد العداد (C41).
8. `UNFULFILLED` يظهر لطلب `OPEN` تجاوز موعد بداية الحجز (C17).
9. لا زر تمديد، ولا تعيين فني يدوي، ولا رفض حجز.

---

### P7 — لوحة الأدمن: الإدارة والإعدادات

**المراجع:** C2، C12، C19، C21، C25، C38، C43، C59 إلى C66، G5، G9.

| # | المهمة |
| --- | --- |
| P7.1 | `/admin/tools`: الموديلات. `ToolForm`: الاسم، والوصف، والقسم، وسعر الساعة واليوم، والوديعة، والحماية، ورابط الفيديو، وأجر الفني (C19)، والتفعيل، والصور مع تحديد الأساسية. المبالغ بـ `MoneyInput` (مضاعفات 5، C66) |
| P7.2 | `/admin/tools/:id`: القطع. `UnitForm`: الكود، والحالة (`AVAILABLE`، `MAINTENANCE`، `LOST`، و`RENTED` تُضبط بالتسليم فقط)، والمالك ونسبته (عدد صحيح 0 إلى 100، C65) |
| P7.3 | عند تحويل قطعة إلى `MAINTENANCE` أو `LOST`: `AffectedBookingsList` بالحجوزات المستقبلية المتأثرة، مع روابطها، **دون أي إلغاء تلقائي** (C38) |
| P7.4 | `/admin/packages`: `PackageForm` يمنع اختيار أدوات المالكين ويعرض `PACKAGE_OWNER_TOOL` إن رجع (C12) |
| P7.5 | `/admin/categories` |
| P7.6 | `/admin/users`: القائمة بفلتر الدور، وإنشاء صاحب أداة (C2) أو فني (G9)، وصفحة المستخدم بعداد عدم الحضور (C40)، و`BanToggle` (C43) |
| P7.7 | `/admin/owner-earnings`: الأرباح بفلتر المالك والحالة، واختيار `PENDING` ثم «صرف» ← `PAID` (C59)، والزر معطّل أثناء الطلب لمنع التكرار |
| P7.8 | `/admin/payments`: سجل الحركات النقدية بفلتر النوع والفترة (C21) |
| P7.9 | `/admin/settings`: `technicianCommissionRate` (0 إلى 100)، و`pricePerKm` و`minimumDeliveryFee` (مضاعفات 5)، فقط ما في جدول `Setting` (C66) |
| P7.10 | `QrLabel`: طباعة بطاقة QR تفتح `/tools/:id/safety` (G5، طلب موافقة على `qrcode.react`) |

**معايير القبول:**
1. لا يمكن حفظ باقة فيها أداة مالك (C12).
2. القطعة `MAINTENANCE` تُظهر حجوزاتها المستقبلية ولا تلغيها (C38).
3. صرف أرباح مرتين مستحيل (C59).
4. الإعدادات ترفض 101% وترفض 27 كسعر (C65، C66).
5. لا حقول في شاشة الإعدادات للفاصل أو السماح أو مهلة الإلغاء أو موقع المقر، فهي في env (C66).

---

### P8 — الفني وصاحب الأداة

**المراجع:** C1، C16 إلى C18، C59، C62، C68، G6، G7، G8.

| # | المهمة |
| --- | --- |
| P8.1 | `/technician/requests`: الطلبات `OPEN` بتحديث دوري، بلا رقم الزبون وعنوانه (G7)، وزر «قبول» |
| P8.2 | عند `REQUEST_ALREADY_TAKEN`: رسالة «أخذ فني آخر هذا الطلب» وإزالته (C1). وعند `OWN_BOOKING`: رسالة «لا يمكنك قبول طلب لحجزك» (C68) |
| P8.3 | `/technician/visits`: القادمة والسابقة. و`/technician/visits/:id`: العنوان ورابط فتحه في الخرائط، والموعد، والأدوات، ورقم الزبون بزر اتصال، و«تم التنفيذ». **لا زر إلغاء** (C18) |
| P8.4 | `/owner`: قطعي (الكود، والأداة، والحالة، وعدد مرات التأجير). و`/owner/earnings`: المستحق `PENDING`، والمدفوع `PAID` بتاريخه |

**معايير القبول:**
1. الطلب المفتوح لا يكشف رقم الزبون ولا عنوانه، لا في الشاشة ولا في رد الخادم الوهمي.
2. فنيان يقبلان معاً (عبر `/dev/mock`): واحد ينجح، والثاني يرى الرسالة (C1).
3. لا زر إلغاء بعد القبول (C18).
4. الربح يظهر للمالك بعد التسليم مباشرة، لا عند الإرجاع (C62).

---

### P9 — التصليب والجودة

| # | المهمة |
| --- | --- |
| P9.1 | تدقيق إمكانية الوصول لكل شاشة (لوحة المفاتيح، والتسميات، والتباين، وaxe للشاشات الحرجة) |
| P9.2 | تدقيق التجاوب: 360 و390 و768 بكسل للزبون والفني والمالك، و1280 و1440 بكسل للأدمن |
| P9.3 | الأداء: تقسيم الحزم (لوحات الأدوار، والخريطة)، وصور كسولة، وهدف أولي: حزمة الدخول أقل من 250 كيلوبايت مضغوطة |
| P9.4 | تغطية الاختبارات: كل الـ mappers والمخازن و`useCountdown` وخطوات الحجز ونماذج التسليم والإرجاع و`BookingActionsPanel`. الهدف 80% أسطراً في `api/` و`store/` و`hooks/` |
| P9.5 | **تشغيل كامل** لكل معايير قبول P2 إلى P8 على MSW، والنتيجة في `docs/reports/acceptance-run-mock.md` |
| P9.6 | مراجعة القواعد R1 إلى R13، وإزالة كل `TODO` غير مسجّل |

---

### P10 — الربط بالخلفية

**الشرط المسبق:** عقد الخلفية النهائي (Swagger أو OpenAPI أو وثيقة)، وبيئة اختبار على HTTPS، وحسابات اختبار لكل دور.

| # | المهمة |
| --- | --- |
| P10.1 | جدول فروق بين العقد النهائي و`api-contract.md`: `docs/reports/contract-diff.md` |
| P10.2 | تحديث `schemas/api/` والـ mappers والـ fixtures. **المكوّنات لا تتغير**، وأي استثناء يُذكر مع السبب |
| P10.3 | تحويل تدريجي حسب المجال بمتغير `VITE_MOCK_DOMAINS`: المذكور يبقى على MSW، والباقي يمر للخادم. الترتيب: auth ← catalog ← bookings ← admin ← technician وowner |
| P10.4 | بعد كل مجال: تشغيل معايير قبوله على الخادم الحقيقي وتسجيل النتيجة |
| P10.5 | أي اختلاف في **السلوك** عن `requirements.md` يُسجّل سؤالاً ويُرفع، ولا يُعالج بالتفاف في الواجهة |
| P10.6 | التحقق من CORS، وانتهاء الرمز، ورفع الصور، و`serverTime`، والصلاحيات |
| P10.7 | تشغيل كامل للمعايير على الخادم: `docs/reports/acceptance-run-live.md` |

---

### P11 — التجهيز للإطلاق

| # | المهمة |
| --- | --- |
| P11.1 | `.env.production`، والتأكد من خلو حزمة الإنتاج من MSW وصفحات `/dev` |
| P11.2 | HTTPS شرط لعمل «موقعي الحالي» |
| P11.3 | favicon من نسخة الأحجام الصغيرة للشعار، و`robots.txt`، وعنوان الصفحة ووصفها |
| P11.4 | `README.md`: التشغيل، والبيئات، والتبديل بين الخادم الوهمي والحقيقي، والاختبار، وقواعد العمل |
| P11.5 | فحص دخان على الإنتاج: تسجيل ← حجز ← تسليم ← إرجاع |

---

### 7.12 الخادم الوهمي (MSW) — مواصفة

الخادم الوهمي **يحاكي سلوك الخلفية كما في `requirements.md`**، لتُختبر الواجهة بالمعايير قبل جاهزية الخلفية.

- `mocks/db.js`: قاعدة بيانات في الذاكرة بشكل `docs/erd.md`، تُبذر من `fixtures/`:
  - أقسام: «أدوات كهربائية»، و«سلالم»، و«تنظيف».
  - أدوات: «مثقب» (قطعتان للشركة، يومي 240، ساعي 15، وديعة 1000، حماية 50)، و«منشار دائري» (قطعة لمالكة اسمها ليلى بنسبة 40%)، و«سلم» (قطعة `MAINTENANCE` عليها حجز مستقبلي)، و«غسالة ضغط» (قطعة `LOST`).
  - باقة «تركيب رفوف» من المثقب وأداة أخرى للشركة.
  - مستخدمون: سامر وهادي (زبونان، وهادي عنده عداد عدم حضور 2)، وليلى (مالكة)، وخالد ومازن (فنيان)، ووسيم (محظور)، والأدمن.
  - الإعدادات: `technicianCommissionRate = 60`، و`pricePerKm = 500`، و`minimumDeliveryFee = 3000`. وقيم env: الفاصل 2 ساعة، والسماح 15 دقيقة، ومهلة الإلغاء 15 دقيقة، وموقع مقر تجريبي.
  - **هذه أرقام اختبار فقط، وليست أسعار الشركة.**
- `mocks/rules/`: قواعد الخلفية **في الخادم الوهمي فقط**: التوافر بالتقاطع والفاصل (C9، C34)، والتفكيك (C11، C14)، والودائع والحماية (C15، C24)، ورسوم التوصيل بـ Haversine (C46 إلى C48، C52)، والتقريب لأقرب 5 (C32، C33)، والانتقالات (§1.2)، ومهلة الإلغاء (C39)، والغرامة (C30، C31، C35)، والاسترداد (C13، C23)، وأرباح المالك (C60، C62)، والفني (C1، C17، C42، C64، C68)، والذرية (C9، C1).
- الحالة تبقى في `localStorage` مع «إعادة ضبط البيانات».
- **لوحة المطور** `/dev/mock` (في التطوير فقط): تبديل المستخدم بنقرة، وتغيير حالة أي قطعة، وتقديم الساعة الوهمية (لاختبار مهلة الإلغاء والتأخير وUNFULFILLED دون انتظار)، وإرسال طلبين متزامنين، وإعادة الضبط، ومحاكاة فشل الشبكة.
- زمن استجابة عشوائي بين 150 و600 ملّي ثانية.

### 7.13 خريطة المسارات

| المسار | الصفحة | الأدوار | المرحلة |
| --- | --- | --- | --- |
| `/` | الرئيسية | الجميع | P3 |
| `/tools` · `/tools/:id` · `/tools/:id/safety` | الكتالوج، والأداة، والاستخدام الآمن | الجميع | P3 |
| `/packages` · `/packages/:id` | الباقات | الجميع | P3 |
| `/login` · `/register` · `/forgot-password` | المصادقة | الزائر | P2 |
| `/cart` | السلة | الجميع | P4 |
| `/checkout` · `/booking/:id/confirmed` | إتمام الحجز | CUSTOMER، OWNER، TECHNICIAN | P4 |
| `/account/bookings` · `/account/bookings/:id` | حجوزاتي | CUSTOMER، OWNER، TECHNICIAN | P5 |
| `/account/profile` | الملف الشخصي | كل مسجل | P2 |
| `/owner` · `/owner/earnings` | صاحب الأداة | OWNER | P8 |
| `/technician/requests` · `/technician/visits` · `/technician/visits/:id` | الفني | TECHNICIAN | P8 |
| `/admin` · `/admin/bookings` · `/admin/bookings/:id` · `/admin/technician-requests` | العمليات | ADMIN | P6 |
| `/admin/tools` · `/admin/tools/:id` · `/admin/packages` · `/admin/categories` | الكتالوج | ADMIN | P7 |
| `/admin/users` · `/admin/users/:id` · `/admin/owner-earnings` · `/admin/payments` · `/admin/settings` | الإدارة | ADMIN | P7 |
| `/dev/ui` · `/dev/mock` | أدوات التطوير | التطوير فقط | P1 |
| `/403` · `*` | الأخطاء | الجميع | P1 |

---

## 8. المتابعة والتقارير

### 8.1 بوابة الجودة (نهاية كل مرحلة، ونتيجتها في التقرير)

```bash
npm run lint          # صفر أخطاء
npm test -- --run     # كل الاختبارات تنجح
npm run build         # بناء ناجح
grep -rnE "#[0-9a-fA-F]{3,6}\b" src/components src/pages                 # فارغ (R9)
grep -rnE "\b(ml|mr|pl|pr)-[0-9]|\b(left|right)-[0-9]" src                # فارغ
grep -rnE "(price|fee|amount|deposit|total|refund)[A-Za-z]*\s*[-+*/]" src --include=*.jsx --include=*.js --exclude-dir=mocks   # فارغ (R3)
```

ثم مراجعة يدوية لمعايير قبول المرحلة على MSW، كل معيار «نجح» أو «فشل» أو «معلّق على سؤال».

### 8.2 قالب `docs/PROGRESS.md`

```markdown
# متابعة تنفيذ واجهة Khan

آخر تحديث: YYYY-MM-DD HH:mm · المرحلة الحالية: Pn · الحالة: قيد التنفيذ | بانتظار الموافقة | معتمدة

| المرحلة | الحالة | البداية | النهاية | المهام | معايير القبول | الأسئلة المفتوحة | التقرير |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | ✅ معتمدة | | | 6/6 | 1/1 | 0 | reports/phase-00.md |
| P1 | 🟡 قيد التنفيذ | | | 9/15 | 0/4 | 2 | — |
| P2 | ⬜ لم تبدأ | | | 0/9 | 0/7 | — | — |

## المرحلة الحالية بالتفصيل
- [x] P1.1 …
- [ ] P1.10 …

## العوائق
- …

## الخطوة التالية
- …
```

الرموز: ⬜ لم تبدأ · 🟡 قيد التنفيذ · 🟠 بانتظار الموافقة · ✅ معتمدة · 🔴 متوقفة على عائق.

### 8.3 قالب تقرير المرحلة `docs/reports/phase-XX.md`

```markdown
# تقرير المرحلة Pn — <الاسم>

## 1. الملخص
## 2. المهام          | # | المهمة | الحالة | الإيداع |
## 3. تغطية القرارات   | القرار | أين نُفّذ | كيف تُحقق منه |
## 4. معايير القبول    | # | المعيار | النتيجة | ملاحظة |
## 5. بوابة الجودة     lint · test (العدد والتغطية) · build (أحجام الحزم) · فحوص §8.1
## 6. انحرافات عن الخطة (لا انحراف عن requirements.md إطلاقاً)
## 7. أسئلة مفتوحة جديدة
## 8. لقطات شاشة (360 و1280 بكسل)
## 9. طلب الموافقة على الانتقال إلى Pn+1
```

### 8.4 صيغة السؤال المفتوح في `docs/OPEN_QUESTIONS.md`

```markdown
## OQ-xx — عنوان قصير
- **الحالة:** مفتوح | محسوم (التاريخ)
- **المرجع:** Cxx / erd.md / Gxx
- **السؤال:** …
- **لماذا يهم:** أي شاشة أو سلوك يتوقف عليه
- **ما بُني مؤقتاً:** سلوك محايد معزول في: <الملف>
- **القرار:** (يُكتب عند الحسم)
```

### 8.5 الأسئلة المفتوحة الموروثة (تُنسخ في P0.4)

| # | السؤال | المرجع | يؤثر على |
| --- | --- | --- | --- |
| OQ-01 | `Tool` موديل و`ToolUnit` قطعة في المخطط، والوثيقة تقول `Tool` قطعة. متى تُربط القطعة بالسطر (`BookingItem.toolUnitId` يقبل الفراغ): عند الحجز آلياً أم يختارها الأدمن عند التسليم؟ | erd.md (1)، §2.1 | التسليم (P6) |
| OQ-02 | مزود SMS، وهل يتحقق من الكود بنفسه أم الخلفية تحفظه (لا مكان له في المخطط) | C67، erd.md (3) | P2، P10 |
| OQ-03 | قواعد كلمة السر، وطول الكود، وصلاحيته، وحدود المحاولات والرسائل | C67، G11 | P2 |
| OQ-04 | تسعير أداة المالك: الأسعار على `Tool` والمالك على `ToolUnit` | C2، erd.md (2) | P7 |
| OQ-05 | `NO_SHOW` حالة حجز أم سبب إلغاء؟ وأين يُحفظ عداد عدم الحضور؟ | C41، C45، erd.md (5) | P6، P7 |
| OQ-06 | أنواع `Payment` لا تشمل الحماية ولا التوصيل والاستلام | §2.3، erd.md (6) | P6، P7 |
| OQ-07 | `cancelledByAdminId` أم `cancelledByUserId`؟ | §2.6، erd.md (4) | mapper فقط |
| OQ-08 | مصدر «رقم الفني المعتمد» المعروض للاستشارة | C7، erd.md (8) | P3 |
| OQ-09 | الحماية خيار للحجز كله أم لكل أداة؟ (`protectionFeeAtBooking` لكل سطر) | §3.1، erd.md | P4 |
| OQ-10 | أجر الفني على كل أداة (`Tool.technicianFee`): كيف يُحسب لحجز فيه عدة أدوات؟ | C19، erd.md (9) | عرض السعر (P4) |
| OQ-11 | الإرجاع الجزئي: هل تُرجع أدوات الحجز في أوقات مختلفة؟ ومتى يصبح الحجز `RETURNED`؟ | `actualReturnTime` لكل سطر | P6 |
| OQ-12 | هل يرى الزبون اسم السائق ورقمه؟ | C58 | P5 |
| OQ-13 | الأسماء العربية لحالات الحجز والقطع وطلب الفني (§9 مقترحة) | — | الشارات (P1) |
| OQ-14 | ألوان الحالات غير المحددة في دليل الهوية (§4.3) | الهوية 1.1 | P1 |
| OQ-15 | مكان `serverTime` في الرد | §6.1 | P1، P10 |
| OQ-16 | نصوص الصفحة الرئيسية التسويقية | — | P3 |
| OQ-17 | سقف السعر اليومي لإيجار الساعات | C27 | الخلفية، وأثره على العرض |
| OQ-18 | الحد الأقصى لتقديم الحجز (كم يوماً مقدماً؟) وأقل مهلة قبل البداية | C9، C34 | منتقي الموعد (P4) |
| OQ-19 | قبول الفني ثم عدم حضوره (غير محسومة في الوثيقة) | C18 | P6 |
| OQ-20 | نص إرشادات الاستعمال: لا حقل له في المخطط (`safetyVideoUrl` فقط) | erd.md (11) | P3 |
| OQ-21 | قيم الـ enum الفعلية (الأدوار، والحالات، ونوع الإيجار) | erd.md (10) | constants، mapper |

### 8.6 Git

- فرع لكل مرحلة `phase/pN-<name>`، ويُدمج في `main` بعد الموافقة.
- Conventional Commits مع مرجع القرار: `feat(checkout): show package split notice (C14)`.
- لا إيداع لكود يفشل في lint أو test.
- علامة عند كل موافقة: `p1-approved`، `p2-approved`، …

### 8.7 تعريف «تمّ» لأي مهمة

1. السلوك يطابق القرار المذكور، ومرجعه في رسالة الإيداع.
2. المعالج الوهمي موجود قبل الشاشة، ويغطي النجاح والأخطاء.
3. حالات التحميل والفراغ والخطأ موجودة.
4. يعمل على 360 بكسل (أو 1280 للأدمن)، وبلوحة المفاتيح.
5. لا مبلغ محسوب، ولا لون مباشر، ولا اتجاه فيزيائي، ولا رمز مكتوب نصاً.
6. الاختبارات المطلوبة مكتوبة وتنجح.
7. `PROGRESS.md` محدّث.

---

## 9. ملحق: الرموز والأسماء العربية

> الرموز من `requirements.md`. **الأسماء العربية مقترحة** (الوثيقة لا تحددها) حتى يحسم OQ-13، وتُعرّف في `constants/` فقط.

| حالة الحجز | الاسم المقترح |
| --- | --- |
| `CONFIRMED` | مؤكَّد |
| `ACTIVE` | جارٍ |
| `RETURNED` | مُعاد |
| `CANCELLED` | ملغى |
| `NO_SHOW` | لم يحضر |

| سبب الإلغاء | الاسم المقترح |
| --- | --- |
| `CUSTOMER_REQUEST` | بطلب الزبون |
| `TOOL_UNAVAILABLE` | الأداة غير متاحة |
| `NO_SHOW` | عدم الحضور |
| `DELIVERY_NOT_POSSIBLE` | تعذّر التوصيل |

| حالة القطعة | الاسم المقترح |
| --- | --- |
| `AVAILABLE` | متاحة |
| `RENTED` | مؤجَّرة |
| `MAINTENANCE` | صيانة |
| `LOST` | مفقودة |

| مستوى الضرر | الاسم المقترح |
| --- | --- |
| `NONE` | سليمة |
| `MINOR` | ضرر بسيط |
| `MAJOR` | ضرر كبير |

| طلب الفني | الاسم المقترح |
| --- | --- |
| `OPEN` | مفتوح |
| `ACCEPTED` | مقبول |
| `COMPLETED` | منفّذ |
| `CANCELLED` | ملغى |
| `UNFULFILLED` (محسوبة) | لم يُنفّذ |

| التسليم والإرجاع | الاسم المقترح |
| --- | --- |
| `PICKUP` | استلام من المقر |
| `DELIVERY` | توصيل |
| `SELF` | أعيدها بنفسي |
| `COLLECTION` | يستلمها السائق |

| نوع الحركة | الاسم المقترح |
| --- | --- |
| `RENT` | إيجار |
| `DEPOSIT` | وديعة |
| `DEPOSIT_REFUND` | استرداد وديعة |
| `LATE_FEE` | غرامة تأخير |
| `TECHNICIAN_FEE` | أجر فني |
| `TECHNICIAN_PAYOUT` | صرف للفني |
| `OWNER_PAYOUT` | صرف للمالك |

---

## 10. أول ما تفعله الآن

1. اقرأ `docs/requirements.md` كاملاً، ثم `docs/erd.md`.
2. ابدأ **P0** وحدها.
3. في نهايتها اكتب التقرير، وحدّث `PROGRESS.md`، و**توقف** لطلب الموافقة.
