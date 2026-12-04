# جدول فروق العقد (P10.1)

> **الحالة:** تعبئة أولى، 2026-12-02، من مجموعة Postman وفحص الخادم مباشرة.
> **المقارنة:** عقد الخلفية (مجموعة Postman) ← [`docs/api-contract.md`](../api-contract.md) (الإصدار 0.4).
> **القاعدة:** الفرق في **الشكل** (اسم حقل، أو مسار، أو غلاف) يُعالج في `src/schemas/api/` و`src/api/mappers/` و`src/api/endpoints.js` والمعالج الوهمي فقط. والفرق في **السلوك** عن `requirements.md` يُسجّل في `OPEN_QUESTIONS.md` ويُرفع، ولا يُلتف عليه في الواجهة (P10.5).

## 0. بيانات العقد المستلم

| البند | القيمة |
| --- | --- |
| مصدر العقد | مجموعة Postman «Khan Backend API (Roles & Pages)». **فيها الطلبات دون أي رد** (`response: []`)، فأشكال الردود غير معروفة |
| تاريخ الاستلام | 2026-12-02 |
| عنوان بيئة الاختبار | `http://217.76.53.136:3030` (NestJS). **HTTP لا HTTPS**: يكفي للتطوير عبر البروكسي، ولا يصلح لموقع منشور على HTTPS (المتصفح يمنع الطلبات المختلطة)، ولا لزر «موقعي الحالي» |
| حسابات الاختبار | **لا يوجد.** ولا يمكن رؤية رد الدخول أو التسجيل دونها (التسجيل يرسل SMS إلى رقم حقيقي) |

### ما هو منشور فعلاً على الخادم (فحص 2026-12-02)

فُحص كل مسار بطلب لا يُنشئ شيئاً: طلب فارغ (ردّه 400 يعني أن المسار موجود)، أو طلب بلا رمز (401 يعني موجود ومحمي).

| المجموعة | في Postman | على الخادم |
| --- | --- | --- |
| المصادقة: `register`، `verify-otp`، `login`، `refresh`، `forgot-password`، `reset-password`، `logout`، `logout-others`، `sessions` | ✅ | ✅ منشورة |
| المستخدمون: `GET/PATCH /users`، `GET /users/:id`، `POST /users/byAdmin`، `PATCH /auth/block/:id`، `PATCH /auth/unban/:id` | ✅ | ✅ منشورة (محمية) |
| الأقسام والأدوات والباقات: `/categories`، `/tools`، `/tools/admin`، `/packages` | ✅ | ✅ منشورة (العامة مفتوحة بلا رمز، 2026-12-03) |
| القطع والصور والإعدادات: `/tool-unit`، `/tool-image`، `/settings` | ✅ | ⛔ **404**: غير منشورة |
| الحجز، والسعر، والفني، وصاحب الأداة، والتسليم والإرجاع، والدفعات، ولوحة الأدمن، ورفع الصور | ⛔ | ⛔ |

## 1. الاصطلاحات العامة

| البند | عقدنا (0.4) | الخلفية | فرق؟ | أين يُعالج |
| --- | --- | --- | --- | --- |
| البادئة | `/api/v1` | لا بادئة: `/auth/login` مباشرة | 🟡 | البروكسي: `DEV_PROXY_PATH=/` (منفّذ). وللإنتاج: `VITE_API_BASE_URL` |
| المصادقة | `Bearer <token>`، بلا تجديد (OQ-33) | `accessToken` و`refreshToken`، و`POST /auth/refresh { token }` | 🔴 OQ-39 | `api/client.js` |
| غلاف الرد | الكيان مباشرة | سكربت Postman يقرأ `res.data || res`: ربما `{ data: … }` | ❓ | mappers، بعد رؤية رد حقيقي |
| غلاف القوائم | `{ items, page, pageSize, total }` | المعاملات `page` و`limit` و`search`. شكل الرد غير معروف | ❓🟡 | mappers و`services/` |
| شكل الخطأ | `{ code, message, fields? }` | NestJS: `{ message: string │ string[], error, statusCode }`، بلا `code`، والرسائل مختلطة عربية وإنجليزية | 🟡 | `api/errors.js`: **منفّذ** (تُعرض الرسائل العربية، والرمز من حالة HTTP) |
| رمز الخطأ | رموز §4 (`PHONE_ALREADY_REGISTERED`…) | لا رموز، فقط حالة HTTP ونص | 🔴 OQ-43 | لا تُميَّز الحالات التي تحتاج سلوكاً خاصاً (مثل «الرقم مسجّل» مع رابط الدخول) |
| وقت الخادم (OQ-15) | `X-Server-Time` | لا توجد. ترويسة `Date` موجودة | 🟡 | `api/serverClock.js` يقرأ `Date` احتياطياً: **يعمل دون تعديل** |
| رقم الهاتف | `^09\d{8}$` | يقبل `09…` و`+9639…` و`009639…` | ✅ | الواجهة ترسل `09…` |
| كلمة السر | 8 أحرف بحرف ورقم (OQ-03) | 8 أحرف على الأقل | ✅ تقريباً | قاعدتنا أشد، فلا تعارض |
| كود OTP | 6 أرقام | 6 أرقام | ✅ | — |
| CORS | — | يسمح لـ `http://localhost:5173` مع `authorization` | ✅ | — |
| قيم الـ enum | أحرف كبيرة | `TECHNICIAN`، `MAINTENANCE`: أحرف كبيرة | ✅ | — |

## 2. نقاط النهاية

الحالة: ✅ مطابقة · 🟡 فرق شكل (mapper) · 🔴 فرق سلوك (سؤال مفتوح) · ⛔ غير موجودة عندهم · ❓ الرد غير معروف.

### auth

| الطريقة | عندنا | عندهم | الفرق | الحالة |
| --- | --- | --- | --- | --- |
| POST | `/auth/otp/request { phone, purpose }` | لا يوجد: `register` يرسل الكود بنفسه، و`forgot-password { phone }` للاستعادة | ترتيب التسجيل معكوس | 🔴 OQ-38 |
| POST | `/auth/otp/verify` ← `{ otpToken }` | `/auth/verify-otp { phone, otp }` للتسجيل فقط | الحقل `otp` لا `code`، ولا `purpose`، والرد ❓ | 🟡❓ |
| POST | `/auth/register { otpToken, password, fullName? }` | `/auth/register { firstName, lastName, phone, password }` **قبل** الكود. وPostman يقول `fullName`، والخادم يطلب `firstName` و`lastName` إلزاميين | الترتيب، والاسم إلزامي ومقسوم | 🔴 OQ-38 |
| POST | `/auth/login` ← `{ token, user }` | `/auth/login` ← `{ accessToken, refreshToken }` (ربما داخل `data`)، و`user` غير معروف | 🟡❓ |
| POST | `/auth/password/reset { otpToken, password }` | `/auth/forgot-password { phone }` ثم `/auth/reset-password { phone, otp, newPassword }`، بلا خطوة تحقق منفصلة | الكود يُفحص مع كلمة السر الجديدة | 🟡 OQ-38 |
| POST | `/auth/logout` | `/auth/logout` | — | ✅❓ |
| — | — | `POST /auth/refresh`، `POST /auth/logout-others`، `GET /auth/sessions` | جديدة | 🔴 OQ-39 |
| GET | `/me` | لا يوجد في Postman. `GET /users/me` يرد 401 بلا رمز، فقد يكون موجوداً أو يطابق `/users/:id` | ❓ OQ-44 |
| PATCH | `/me { fullName }` | `PATCH /users { fullName }` | المسار. والخادم يستعمل `firstName` و`lastName` في التسجيل | 🟡 OQ-38 |

### catalog (✅ محوَّل إلى الخادم، 2026-12-03)

| الطريقة | عندنا | عندهم (Postman) | الفرق | الحالة |
| --- | --- | --- | --- | --- |
| GET | `/config/public` | لا يوجد | المقر، ومهلة الإلغاء، ورقم الاستشارة | ⛔ |
| GET | `/categories` | `/categories`، و`/categories/:id` | حقول إضافية (`createdAt`، `updatedAt`) تمر | ✅ |
| GET | `/tools?q&categoryId&page&pageSize` | `/tools?search&categoryId&page&limit` ← `{ items, total, totalPages }` | أسماء المعاملات، والقسم كائن `category`، والصور `images[].imageUrl` نسبية. الـ service والـ mapper يترجمان | ✅ |
| GET | `/tools/:id` | `/tools/:id` | لا `protectionFee` لكل أداة (نسبة من الإيجار، OQ-46): صفحة الأداة تقول «يُحسب نسبةً من الإيجار». ولا `availability` (OQ-37): لا شارة حالة. ولا `consultPhone` لكل أداة: الرقم من `/config/public` (وهمي) | 🟡 |
| GET | `/packages`، `/packages/:id` | نفسها | القائمة مصفوفة بلا ترقيم (الـ mapper يقطع الصفحة)، والأدوات في `packageTools[].tool` مع `quantity` (تُحفظ في الـ mapper ولا تُعرض، OQ-40) | 🟡 OQ-40 |

### bookings, technician, owner

| المجال | عندهم |
| --- | --- |
| bookings (5 نقاط) | ⛔ لا شيء |
| technician (5 نقاط) | ⛔ لا شيء |
| owner (2 نقطة) | ⛔ لا شيء |

### admin

| الطريقة | عندنا | عندهم (Postman) | الحالة |
| --- | --- | --- | --- |
| GET | `/admin/dashboard`، `/admin/bookings`، `/admin/bookings/:id` | لا يوجد | ⛔ |
| — | السائق، ومعاينة التسليم والتسليم، ومعاينة الإرجاع والإرجاع، والإلغاء، وعدم الحضور | لا يوجد | ⛔ |
| GET / POST | `/admin/technician-requests`، و`/payout` | لا يوجد | ⛔ |
| GET / POST | `/admin/tools` | `GET /tools/admin?page&limit&search&isActive`، و`POST /tools` (form-data مع `image`) | 🟡 ⛔ غير منشور |
| GET / PUT / DELETE | `/admin/tools/:id` | `GET /tools/admin/:id`، و`PATCH /tools/:id`، و`PATCH /tools/:id/toggle-active`. لا حذف | 🟡 ⛔ غير منشور |
| — | حقول الأداة: `protectionFee`، و`technicianFee`، و`safetyVideoUrl` | غائبة من نموذج الإنشاء. والفيديو **ملف يُرفع**: `PATCH /tools/:id/safety-video` | 🔴 OQ-41 |
| POST / DELETE / PATCH | `/admin/tools/:id/images…` | `POST /tool-image/:toolId` (حتى 5)، و`PATCH /tool-image/:id/primary`، و`DELETE /tool-image/:id` | 🟡 ⛔ غير منشور |
| GET / POST | `/admin/tools/:id/units` | `GET /tool-unit`، و`POST /tool-unit { toolId, code, ownerId, ownerCommissionRate }` | 🟡 ⛔ غير منشور |
| PUT | `/admin/units/:id` | `PATCH /tool-unit/:id { status, isActive }` | 🟡 (`isActive` جديد) ⛔ غير منشور |
| GET | `/admin/units/:id/affected-bookings` | لا يوجد | ⛔ |
| CRUD | `/admin/packages` | `POST /packages` (form-data، و`items` نص JSON)، و`GET /packages/admin`، و`PATCH /packages/:id`، و`toggle-active`، و`POST/DELETE /packages/:id/tools` | 🟡 OQ-40 ⛔ غير منشور |
| CRUD | `/admin/categories` | `POST /categories`، و`PATCH /categories/:id`، و`DELETE /categories/:id` | 🟡 ⛔ غير منشور |
| GET / POST | `/admin/users` | `GET /users`، و`POST /users/byAdmin { fullName, phone, password, role }` | 🟡 (الأدمن يضع كلمة السر) منشور |
| GET | `/admin/users/:id` | `GET /users/:id` | ✅❓ منشور |
| PUT | `/admin/users/:id/ban { isBanned }` | `PATCH /auth/block/:id` و`PATCH /auth/unban/:id` | 🟡 منشور |
| GET / POST | `/admin/owner-earnings`، و`/payout` | لا يوجد | ⛔ |
| GET | `/admin/payments` | لا يوجد | ⛔ |
| GET / PUT | `/admin/settings` (3 قيم) | `GET /settings`، و`GET/PATCH /settings/:key { value }` بمفاتيح مثل `DELIVERY_BASE_FEE`، والقيمة نص | 🔴 OQ-42 ⛔ غير منشور |
| POST | `/media` | لا يوجد (الصور تُرفع مع الأداة) | ⛔ |

## 3. القرارات المؤقتة (api-contract.md §2)

لا يمكن الحكم على معظمها قبل نشر الحجز والكتالوج. ما ظهر حتى الآن:

| القرار | المؤقت عندنا | ما ظهر من الخلفية | يتغير في الواجهة |
| --- | --- | --- | --- |
| OQ-03 | كلمة السر 8 أحرف بحرف ورقم، والكود 6 أرقام | 8 أحرف على الأقل، والكود 6 أرقام | لا شيء |
| OQ-15 | `X-Server-Time` | ترويسة `Date` | لا شيء (يعمل) |
| OQ-21 | أحرف كبيرة | أحرف كبيرة | لا شيء |
| OQ-33 | لا تجديد للرمز | `refreshToken` وجلسات | OQ-39 |
| البقية | — | لم تُنشر نقاطها | — |

## 4. ملاحظات التحويل التدريجي (P10.3)

- **الإعداد المنفّذ:** `DEV_PROXY_TARGET=http://217.76.53.136:3030` و`DEV_PROXY_PATH=/`. جُرّب: طلب دخول عبر خادم التطوير وصل إلى الخلفية ورجع برسالتها العربية.
- **`auth` محوَّل (2026-12-02):** `npm run dev:backend` يرسل المصادقة إلى الخلفية، والباقي إلى الخادم الوهمي (`.env.backend`). وقُدّر شكل الردود غير المعروفة بمرونة (OQ-44). و`catalog` غير منشور.
- **`catalog` محوَّل (2026-12-03):** وتنبيه: السلة والحجز ما زالا على الخادم الوهمي، ومعرّفات أدوات الخلفية لا تطابق أدوات الخادم الوهمي. فأداة من الكتالوج الحقيقي تُسعَّر في عرض السعر الوهمي بأداة وهمية تحمل المعرّف نفسه (أو تُرفض إن لم توجد). يزول هذا حين تنشر الخلفية الحجز.
- **الخلط بين الرمز الحقيقي والمجالات الوهمية (منفّذ):** `mocks/handlers/guard.js` يقرأ JWT الخلفية دون تحقق، ويربطه بمستخدم وهمي بالرقم نفسه، أو بأول مستخدم وهمي بالدور نفسه. فالأدمن الحقيقي يرى لوحة الأدمن الوهمية، والزبون الحقيقي يحجز على الخادم الوهمي. وإن لم يكن الرمز JWT ترد المجالات الوهمية بـ `401`.

## 5. نتيجة كل مجال على الخادم الحقيقي (P10.4)

| المجال | تاريخ التحويل | معايير القبول | النتيجة | ملاحظات |
| --- | --- | --- | --- | --- |
| auth | 2026-12-02 (`npm run dev:backend`) | P2 (8) | جزئي | مُكيَّف على عقد الخلفية، والخادم الوهمي يتبع العقد نفسه. جُرّب حياً: الدخول الفاشل يعرض رسالة الخلفية. لم يُجرَّب نجاح الدخول أو التسجيل: لا حساب اختبار، والتسجيل يرسل SMS حقيقية |
| catalog | 2026-12-03 | P3 (5) | جزئي | جُرّب حياً عبر البروكسي: الأقسام والأدوات والباقات وصورها تُعرض من الخلفية. 1 و5 سلوك واجهة لم يتغير. 2 (إخفاء غير المفعّلة) مسؤولية الخلفية، ولم يُجرَّب بلا حساب أدمن. 3 ناقص الحماية لكل أداة وحالة الأداة (OQ-46، OQ-37). 4 يعمل برقم `/config/public` الوهمي |
| bookings | 2026-12-03 | P4 (8)، P5 (3) | جزئي | العقد الثالث (§7). جُرّب حياً: الإضافة إلى السلة، والتأكيد، والتفاصيل، والإلغاء، والقائمة. حفظ عنوان التوصيل يرد 500 (OQ-51). P4-4 وP4-5 تغيّرا: لا موعد (OQ-47) |
| admin | — | P6 (9)، P7 (5) | لم يبدأ | المستخدمون فقط منشورون |
| technician | — | P8 (1 إلى 3) | لم يبدأ | غير موجود |
| owner | — | P8 (4) | لم يبدأ | غير موجود |

---

## 6. العقد الثاني: مجموعة «khan-api» (2026-12-02)

وصلت مجموعة أكمل فيها أشكال الردود. وكل ما فيها منشور على الخادم (فُحص بطلبات لا تُنشئ شيئاً: المحمي يرد `401`، والعام يرد `200`). قاعدة البيانات فارغة حالياً (لا أقسام ولا أدوات).

| البند | ما تقوله المجموعة | ما بُني في الواجهة |
| --- | --- | --- |
| الغلاف | كل نجاح `{ success: true, data }` | يُزال مرة واحدة في `api/client.js` (`unwrapEnvelope`) |
| روابط الصور والفيديو | نسبية (`uploads/...`) | `api/media.js` يضيف عنوان الخادم. في التطوير تمر عبر البروكسي |
| لوحة الأدمن | كلها تحت `/admin`: المستخدمون، والأقسام، والأدوات، و`tool-units`، و`tool-images`، والباقات، والإعدادات | **محوّلة إلى الخادم** (المجال `admin`) |
| الأدوات | الإنشاء multipart مع الصورة والقطع، والتعديل PATCH، و`toggle-active`، والفيديو ملف | `ToolForm` يطلب الصورة وأكواد القطع عند الإنشاء، وقسم جديد لرفع الفيديو، والتفعيل من النموذج |
| القطع | `code` و`ownerCommissionRate` فقط، ولا تعديل لقطعة مؤجّرة | الحالة للقراءة فقط (OQ-45) |
| الصور | حتى 5 في الطلب، ولا تُحذف الأساسية | رفع متعدد، ولا زر حذف على الأساسية |
| الباقات | multipart، والأدوات تُعدّل واحدة واحدة، ولا حذف | الخدمة ترسل الفروق (الإضافة أولاً)، وإخفاء وإظهار بدل الحذف |
| المستخدمون | القائمة كلها دون ترقيم، والإنشاء بالاسم الأول والأخير، و`block` و`unban` | التصفية والترقيم في الخدمة، والاسم بحقلين، والحظر ثم إعادة القراءة |
| الإعدادات | أربعة مفاتيح، وكل مفتاح يُعدّل وحده | حقل رابع لنسبة الحماية، ويُرسل المتغيّر فقط |
| الكتالوج العام والملف الشخصي | منشوران | **لم يُحوّلا بعد** (الخطوة التالية) |
| الحجز والفني وصاحب الأداة والعمليات اليومية | غير موجودة | باقية على الخادم الوهمي (المجالات `bookings` و`operations` و`technician` و`owner` و`config`) |

---

## 7. العقد الثالث: «Khan API — Full» وFRONTEND_BREAKING_CHANGES (2026-12-03)

قرارات مديرة المشروع: نتبع تدفق الخلفية، والكتالوج العام على الخادم، ولا ضرب في الواجهة، وما لم يُنشر يُبنى الآن على الخادم الوهمي بحسب الوثيقة. العيّنات الحقيقية في `reports/samples/` (حجز تجريبي أُنشئ ثم أُلغي بإذن مديرة المشروع).

| البند | الخلفية | الواجهة |
| --- | --- | --- |
| السلة | على الخادم: `GET/POST /bookings/cart`، و`/cart/items`، و`DELETE /cart/items/:id` و`/cart/packages/:id`، وحجز مؤقت 5 دقائق يتجدد مع كل تغيير | `cartService` و`useCart`. `cartStore` صار مسودة فقط (الإصدار 3). الزائر يُطلب منه الدخول قبل الإضافة |
| الباقة الناقصة | تُضاف أدواتها المتاحة مع `notice` | تنبيه بنص الخادم |
| التسليم والإرجاع | `PUT /bookings/cart/delivery` بـ `addressText` و`latitude` و`longitude` | الخطوة الأولى تحفظ على السلة قبل الانتقال. ⚠️ 500 مع العنوان (OQ-51) |
| الإيجار | لا موعد: `rentalType` (`HOURLY`/`DAILY`) و`duration` عند التأكيد | `RentalStep`، والتحويل `HOUR`↔`HOURLY` في `mappers/cart.js` (OQ-47) |
| عرض السعر | لا يوجد. الملخص: `perHour` و`perDay` و`depositTotal` و`deliveryTotal` و`protectionPercent` وأجر الفني | يُعرض كما هو، والإجمالي من `rentalTotal` بعد التأكيد (OQ-48) |
| التأكيد | `POST /bookings/confirm` بـ `withProtection` و`withTechnician`. `409` يعني تغيّرت السلة: `removedTools` و`splitPackages` و`cart` | `CartChangedNotice` والسلة الجديدة في الكاش، ثم تأكيد من جديد |
| حجوزاتي | `GET /bookings/my?page&limit&status` → `{ items, total, totalPages }`، و`GET /bookings/:id`، و`PATCH /bookings/:id/cancel` | `mapBooking` و`mapBookingList`. التبويبان من حالة الحجز |
| مهلة الإلغاء | `selfCancelDeadline` (30 دقيقة من التأكيد) | العداد منه (R12)، OQ-50 |
| الملخص بشكلين | الخادم الحي: `technicianFee`/`technicianAvailable`. الوثيقة: كائن `technician` | المخطط يقبل الاثنين |
| عمليات الأدمن للحجوزات، والفني، وأرباح المالك، والدفعات، وحالة القطعة | في الوثيقة، غير منشورة | على الخادم الوهمي (المجالات `operations` و`technician` و`owner`). الخطوة التالية: مطابقتها لشكل الوثيقة |
