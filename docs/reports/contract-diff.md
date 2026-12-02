# جدول فروق العقد (P10.1): قالب

> **الحالة:** قالب فارغ. جُهّز قبل وصول عقد الخلفية (2026-11-30) لتبدأ P10 بالتعبئة مباشرة.
> **المقارنة:** عقد الخلفية النهائي ← [`docs/api-contract.md`](../api-contract.md) (الإصدار 0.4).
> **القاعدة:** الفرق في **الشكل** (اسم حقل، أو مسار، أو غلاف) يُعالج في `src/schemas/api/` و`src/api/mappers/` و`src/api/endpoints.js` والمعالج الوهمي فقط. والفرق في **السلوك** عن `requirements.md` يُسجّل في `OPEN_QUESTIONS.md` ويُرفع، ولا يُلتف عليه في الواجهة (P10.5).

## 0. بيانات العقد المستلم

| البند | القيمة |
| --- | --- |
| مصدر العقد (OpenAPI، أو Swagger، أو وثيقة) | |
| تاريخ الاستلام والإصدار | |
| عنوان بيئة الاختبار (HTTPS) | |
| حسابات الاختبار (أدمن، وزبون، ومالك، وفني) | |

## 1. الاصطلاحات العامة

| البند | عقدنا (0.3) | عقد الخلفية | فرق؟ | أين يُعالج |
| --- | --- | --- | --- | --- |
| البادئة | `/api/v1` | | | `VITE_API_BASE_URL` |
| المصادقة | `Authorization: Bearer <token>` | | | `api/client.js` |
| غلاف القوائم | `{ items, page, pageSize, total }` | | | mappers |
| شكل الخطأ | `{ code, message, fields? }` | | | `api/errors.js` |
| وقت الخادم (OQ-15) | ترويسة `X-Server-Time` | | | `api/serverClock.js` |
| التاريخ والوقت | ISO 8601 مع المنطقة الزمنية | | | mappers |
| المبالغ | أعداد صحيحة، والنقدية مقرّبة لأقرب 5 | | | — |
| قيم الـ enum (OQ-21) | أحرف كبيرة (`CONFIRMED`، `PICKUP`…) | | | `constants/` و mappers |
| CORS | | | | الخلفية |
| مدة صلاحية الرمز (OQ-33) | تقررها الخلفية | | | — |

## 2. نقاط النهاية

الحالة: ✅ مطابقة · 🟡 فرق شكل (mapper) · 🔴 فرق سلوك (سؤال مفتوح) · ⛔ غير موجودة في عقدهم.

### auth

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/otp/request` | | | | | |
| POST | `/auth/otp/verify` | | | | | |
| POST | `/auth/register` | | | | | |
| POST | `/auth/login` | | | | | |
| POST | `/auth/password/reset` | | | | | |
| POST | `/auth/logout` | | | | | |
| GET | `/me` | | | | | |
| PATCH | `/me` | | | | | |

### catalog

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/config/public` | | | | | |
| GET | `/categories` | | | | | |
| GET | `/tools` | | | | | |
| GET | `/tools/:id` | | | | | |
| GET | `/packages` | | | | | |
| GET | `/packages/:id` | | | | | |

### bookings

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/bookings/quote` | | | | | |
| POST | `/bookings` | | | | | |
| GET | `/bookings` | | | | | |
| GET | `/bookings/:id` | | | | | |
| POST | `/bookings/:id/cancel` | | | | | |

### admin

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/admin/dashboard` | | | | | |
| GET | `/admin/bookings` | | | | | |
| GET | `/admin/bookings/:id` | | | | | |
| PUT | `/admin/bookings/:id/driver` | | | | | |
| POST | `/admin/bookings/:id/handover/preview` | | | | | |
| POST | `/admin/bookings/:id/handover` | | | | | |
| POST | `/admin/bookings/:id/return/preview` | | | | | |
| POST | `/admin/bookings/:id/return` | | | | | |
| POST | `/admin/bookings/:id/cancel` | | | | | |
| POST | `/admin/bookings/:id/no-show` | | | | | |
| GET | `/admin/technician-requests` | | | | | |
| POST | `/admin/technician-requests/:id/payout` | | | | | |
| GET / POST | `/admin/tools` | | | | | |
| GET / PUT / DELETE | `/admin/tools/:id` | | | | | |
| POST / DELETE / PATCH | `/admin/tools/:id/images`، `/admin/tools/:id/images/:imageId` | | | | | |
| GET / POST | `/admin/tools/:id/units` | | | | | |
| PUT | `/admin/units/:id` | | | | | |
| GET | `/admin/units/:id/affected-bookings` | | | | | |
| GET / POST / PUT / DELETE | `/admin/packages`، `/admin/packages/:id` | | | | | |
| GET / POST / PUT / DELETE | `/admin/categories`، `/admin/categories/:id` | | | | | |
| GET / POST | `/admin/users` | | | | | |
| GET | `/admin/users/:id` | | | | | |
| PUT | `/admin/users/:id/ban` | | | | | |
| GET | `/admin/owner-earnings` | | | | | |
| POST | `/admin/owner-earnings/payout` | | | | | |
| GET | `/admin/payments` | | | | | |
| GET / PUT | `/admin/settings` | | | | | |
| POST | `/media` | | | | | |

### technician

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/technician/requests/open` | | | | | |
| POST | `/technician/requests/:id/accept` | | | | | |
| GET | `/technician/visits` | | | | | |
| GET | `/technician/visits/:id` | | | | | |
| POST | `/technician/visits/:id/complete` | | | | | |

### owner

| الطريقة | المسار عندنا | المسار عندهم | فروق الطلب | فروق الرد | رموز الأخطاء | الحالة |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/owner/units` | | | | | |
| GET | `/owner/earnings` | | | | | |

## 3. القرارات المؤقتة (api-contract.md §2)

كل سطر: هل أكّد عقد الخلفية القرار، أم خالفه؟ وعند المخالفة ما الذي يتغير.

| القرار | المؤقت عندنا | ما قرّرته الخلفية | يتغير في الواجهة |
| --- | --- | --- | --- |
| OQ-01 | الخادم يربط القطعة آلياً، والأدمن يبدّلها عند التسليم | | |
| OQ-03 | كلمة السر 8 أحرف بحرف ورقم، والكود 6 أرقام لمدة 5 دقائق | | |
| OQ-04 | أداة المالك موديل مستقل بأسعاره | | |
| OQ-05 | `NO_SHOW` حالة حجز | | |
| OQ-06 | أنواع `Payment` إضافية | | |
| OQ-07 | `cancelledByUserId` | | |
| OQ-08 | `consultPhone` في `/config/public` | | |
| OQ-09 | الحماية للحجز كله | | |
| OQ-10 | أجر الفني = مجموع أجور الأدوات | | |
| OQ-11 | لا إرجاع جزئي | | |
| OQ-12، OQ-25 | الزبون يرى السائق والفني | | |
| OQ-15 | `X-Server-Time` | | |
| OQ-18، OQ-27 | حدود الموعد والمدة في `/config/public` | | |
| OQ-22 | طلب فني واحد لكل حجز | | |
| OQ-23 | `MAJOR` يحوّل القطعة إلى صيانة | | |
| OQ-26 | التسليم والإرجاع تأكيد لا مبلغ | | |
| OQ-28 | الطلب يختفي بعد بداية الحجز | | |
| OQ-29 | حقول دفعات المالك والفني | | |
| OQ-33 | `POST /auth/logout` بلا تجديد للرمز | | |
| OQ-37 | حقل `availability` (حالة الأداة الآن) في `ToolCard` و`ToolDetails` | | |

## 4. ملاحظات التحويل التدريجي (P10.3)

- المفتاح: `VITE_MOCK_DOMAINS` (المجالات التي تبقى وهمية) و`DEV_PROXY_TARGET` (عنوان الخلفية في التطوير). الشرح في `README.md`.
- الترتيب: auth ← catalog ← bookings ← admin ← technician وowner.
- **تنبيه على الخلط:** ما دام `auth` وهمياً، فالرمز وهمي ولا تقبله الخلفية. وحين يصير `auth` حقيقياً، لا تعرف المجالات الوهمية الباقية الرمز الحقيقي فترد بـ 401. لذلك يبدأ التحويل بـ `auth` وحده مع المجالات العامة (`catalog`)، ثم يُكيَّف `src/mocks/handlers/guard.js` ليقبل الرمز الحقيقي في المرحلة الانتقالية (مثلاً بقراءة الرقم من `/me` الحقيقي)، أو تُحوَّل المجالات المحمية دفعة واحدة. يُقرَّر ذلك عند بدء P10 بحسب شكل رمز الخلفية.

## 5. نتيجة كل مجال على الخادم الحقيقي (P10.4)

| المجال | تاريخ التحويل | معايير القبول | النتيجة | ملاحظات |
| --- | --- | --- | --- | --- |
| auth | | P2 (8) | | |
| catalog | | P3 (5) | | |
| bookings | | P4 (8)، P5 (3) | | |
| admin | | P6 (9)، P7 (5) | | |
| technician | | P8 (1 إلى 3) | | |
| owner | | P8 (4) | | |
