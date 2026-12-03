# عقد الـ API المؤقت لمنصة Khan

> **الإصدار:** 0.6 · 2026-12-03 · **الحالة:** مقترح من فريق الواجهة، بانتظار مراجعة فريق الخلفية.
> **المرجع:** `docs/requirements.md` (القرارات C1 إلى C70) و`docs/erd.md`.
> **المخططات المقابلة:** `src/schemas/api/` (Zod). كل مثال JSON في هذا الملف يُفحص آلياً مقابل مخططه في الاختبارات، فلا يختلف المثال عن المخطط.

## 0. لمن هذا الملف، وماذا نطلب

بنت الواجهة خادماً وهمياً (MSW) على هذا العقد لتعمل قبل جاهزية الخلفية. **الأسماء والأشكال النهائية يقررها فريق الخلفية.** عند الاختلاف نعدّل في الواجهة طبقة الـ mappers والخادم الوهمي فقط، ولا تتغير الشاشات.

نطلب من فريق الخلفية:

1. مراجعة نقاط النهاية في القسم 3 وإرسال الفروق (أسماء، وحقول، وأنواع).
2. **تأكيد القرارات المؤقتة في القسم 2 أو رفضها.** هي قرارات اتخذتها الواجهة لتعمل، وبعضها يمس سلوك الخلفية.
3. تأكيد قيم الـ enum في القسم 5.
4. إرسال العقد النهائي (OpenAPI أو وثيقة) قبل مرحلة الربط P10.

---

## 1. الاصطلاحات

| البند | القاعدة |
| --- | --- |
| البادئة | `/api/v1` |
| التنسيق | JSON بترميز UTF-8. رفع الصور وحده `multipart/form-data` |
| المصادقة | `Authorization: Bearer <token>`. الرمز يُعاد من `register` و`login` |
| التاريخ والوقت | ISO 8601 مع المنطقة الزمنية دائماً، مثل `2026-12-05T10:00:00+03:00` أو `...Z`. الواجهة تعرض بتوقيت `Asia/Damascus` |
| وقت الخادم | ترويسة `X-Server-Time` (ISO) في **كل** رد، مع `Access-Control-Expose-Headers: X-Server-Time`. تستعملها الواجهة لتصحيح عدّاد مهلة الإلغاء (OQ-15) |
| المبالغ | أعداد بالليرة. **أسطر الحساب** (إيجار سطر، وديعة، غرامة) قد تحمل قيمتها الدقيقة. **المبالغ النقدية** (`payableAtHandover`، وكل `Payment`) أعداد صحيحة من مضاعفات 5 (C32، C33). الواجهة لا تحسب ولا تقرّب أي مبلغ: تعرض ما يُرسل |
| القوائم المرقّمة | `{ items, page, pageSize, total }`، و`page` يبدأ من 1 |
| المعرّفات | أعداد صحيحة كما في المخطط. تقبل الواجهة النصوص أيضاً إن استُعملت UUID |
| الحقول الفارغة | `null` أو غياب الحقل، كلاهما مقبول للحقول الاختيارية |
| الأخطاء | `{ code, message?, fields?, retryAfterSeconds? }` مع رمز HTTP مناسب (القسم 4). `message` بالعربية إن أمكن، وإلا تستعمل الواجهة رسالتها الاحتياطية حسب `code` |

مثال على جسم الخطأ:

<!-- schema: errorBodySchema -->
```json
{
  "code": "VALIDATION_ERROR",
  "message": "بعض الحقول غير صحيحة",
  "fields": { "phone": "رقم الموبايل غير صحيح" }
}
```

---

## 2. قرارات مؤقتة تحتاج تأكيد الخلفية

اتخذتها الواجهة بتفويض من مديرة المشروع (`docs/OPEN_QUESTIONS.md`). كل قرار معزول في مكان واحد في الواجهة، فتغييره لا يمس الشاشات.

| # | القرار | أثره على العقد |
| --- | --- | --- |
| OQ-01 | الخادم يربط القطعة (`ToolUnit`) بسطر الحجز آلياً عند الإنشاء. والأدمن يستطيع تبديلها عند التسليم بقطعة متاحة من الموديل نفسه | `unitOptions` اختياري في معاينة التسليم، و`unitId` اختياري في جسم التسليم |
| OQ-03 | كلمة السر 8 أحرف على الأقل، وفيها حرف ورقم. الكود 6 أرقام وصلاحيته 5 دقائق، و5 محاولات، وإعادة الإرسال بعد 60 ثانية، و5 رسائل في الساعة لكل رقم | `retryAfterSeconds` في أخطاء `OTP_RATE_LIMITED` إن أمكن |
| OQ-04 | أداة المالك موديل `Tool` مستقل بأسعاره. قطع الموديل الواحد كلها للشركة، أو كلها لمالك واحد | `VALIDATION_ERROR` عند خلط المالكين في قطع موديل |
| OQ-05 | `NO_SHOW` **حالة حجز**. عداد عدم الحضور يحسبه الخادم | `status: "NO_SHOW"`، و`noShowCount` في بيانات المستخدم للأدمن. والواجهة تقبل أيضاً `CANCELLED` مع `cancelReason: "NO_SHOW"` |
| OQ-06 | أنواع حركات إضافية: `PROTECTION_FEE`، و`DELIVERY_FEE`، و`COLLECTION_FEE` | `Payment.type`. الواجهة تعرض أي نوع يصلها |
| OQ-07 | اسم الحقل `cancelledByUserId` | للأدمن فقط |
| OQ-08 | رقم استشارة عام واحد في env الخلفية | `consultPhone` في `/config/public`، واختياري في تفاصيل الأداة |
| OQ-09 | خيار الحماية واحد للحجز كله، ويُطبَّق على كل سطر | `protectionSelected: boolean` |
| OQ-10 | أجر الفني لحجز متعدد الأدوات = مجموع `technicianFee` لأدواته (في الخادم الوهمي فقط) | `technicianFee` في عرض السعر من الخادم |
| OQ-11 | لا إرجاع جزئي في هذه النسخة: الإرجاع لكل الأسطر معاً، ولكل سطر وقته | `return` بكل الأسطر |
| OQ-12، OQ-25 | الزبون يرى اسم السائق ورقمه، واسم الفني ورقمه بعد القبول | `delivery.driverName/driverPhone`، و`technicianRequest.technicianName/technicianPhone` في حجز الزبون |
| OQ-15 | وقت الخادم في ترويسة `X-Server-Time` | القسم 1 |
| OQ-18، OQ-27 | حدود الموعد والمدة تأتي من الخادم إن وُجدت | `maxAdvanceDays`، و`minLeadMinutes`، و`maxDuration` في `/config/public`، وكلها اختيارية |
| OQ-19 | قبول الفني ثم عدم حضوره يُعالج خارج النظام | لا نقطة نهاية |
| OQ-22 | طلب فني واحد على الأكثر لكل حجز | `technicianRequest` مفرد |
| OQ-23 | الإرجاع بضرر `MAJOR` يحوّل القطعة إلى `MAINTENANCE` آلياً | `affectedBookings` في رد الإرجاع |
| OQ-26 | التسليم والإرجاع **تأكيد لا مبلغ**: الأدمن لا يُدخل أرقاماً، فكلها من المعاينة | `confirmCashReceived: true` و`confirmSettlement: true` بدل `cashReceived` و`lateFeeCollected` و`depositRefunded`. وإن تغيّرت المبالغ بين المعاينة والتأكيد: `409 INVALID_STATE` |
| OQ-28 | الطلب `OPEN` يختفي من قائمة الفنيين بعد بداية الحجز | قبوله بعدها: `422 INVALID_STATE` |
| OQ-33 | نقطة `POST /auth/logout` تبطل الرمز على الخادم، وترد `204` حتى لرمز منتهٍ أو مبطل. الواجهة تستدعيها دون انتظار، وتحذف الجلسة محلياً في كل الأحوال. لا تجديد للرمز (refresh): انتهاؤه يعيد إلى الدخول. ومدة صلاحيته تقررها الخلفية | نقطة نهاية جديدة في §3.1 |
| OQ-29 | `OWNER_PAYOUT` بلا حجز ومستفيده المالك. `TECHNICIAN_PAYOUT` بالحجز ومستفيده الفني | `Payment.bookingId` يقبل الفراغ |

**تنبيه على الوثيقة:** في §2.3 من `requirements.md` يُشار إلى «سقف السعر اليومي» بالرمز C27، بينما C27 في سجل القرارات هو «وديعة أكبر للمعدات عالية القيمة». اعتمدت الواجهة نص السجل (OQ-24). وسقف السعر اليومي ما زال مسألة مفتوحة (OQ-17)، والواجهة تعرض ما يرسله الخادم أياً كان القرار.

---

## 3. نقاط النهاية

### 3.1 المصادقة والحساب (C43، C67، C68، G1، G2، G11)

> **منذ 0.5 (2026-12-02):** هذا القسم يتبع عقد الخلفية (مجموعة Postman) لا مقترحنا الأول. الفروق وأسبابها في `reports/contract-diff.md`، والأسئلة المفتوحة OQ-38 وOQ-39 وOQ-43 وOQ-44. المسارات بلا بادئة على خادم الخلفية.

| الطريقة | المسار | الجسم | الرد | الأخطاء |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | `{ firstName, lastName, phone, password }` | يرسل الكود برسالة نصية. الرد غير مهم للواجهة | `409` رقم مسجّل، `400` تحقق، `429` رسائل كثيرة |
| POST | `/auth/verify-otp` | `{ phone, otp }` | إما `{ accessToken, refreshToken, user? }` فيدخل المستخدم مباشرة، أو بلا رموز فيذهب إلى الدخول | `400` كود خاطئ أو منتهٍ، `429` محاولات كثيرة |
| POST | `/auth/login` | `{ phone, password }` | `{ accessToken, refreshToken, user? }` | `401` بيانات خاطئة، `403` محظور |
| POST | `/auth/refresh` | `{ token }` (رمز التجديد) | `{ accessToken, refreshToken? }` | `401` |
| POST | `/auth/forgot-password` | `{ phone }` | يرسل الكود | `429` |
| POST | `/auth/reset-password` | `{ phone, otp, newPassword }` | — | `400` كود خاطئ أو منتهٍ، أو كلمة سر قصيرة |
| POST | `/auth/logout` | — (الرمز في الترويسة) | — | — |
| GET | `/users/me` | — | `user` (OQ-44: المسار مفترض) | `401`، `403` محظور |
| PATCH | `/users` | `{ fullName }` | `user` أو لا شيء | `400` |

- الرد قد يأتي مغلّفاً بـ `{ data: … }`، والمستخدم قد يأتي بـ `fullName` أو `firstName` و`lastName`، والرقم بـ `09` أو `+963`. الواجهة تقبل كل ذلك.
- إن لم يُرجع الدخول المستخدم، تطلب الواجهة `GET /users/me`، ثم تقرأ الدور من الـ JWT إن فشل ذلك (OQ-44).
- عند `401` في أي طلب غير `/auth/*`، تجدد الواجهة الرمز مرة واحدة بصمت بـ `/auth/refresh` ثم تعيد الطلب. وإن فشل التجديد تُخرج المستخدم (OQ-39).
- الخطأ بشكل NestJS: `{ message: string │ string[], error, statusCode }`. نطلب إضافة `code` (OQ-43)، والواجهة تعرض الرسائل العربية منه.
- المحظور يُرد عليه بـ `403`، فتُخرجه الواجهة (C43).
- مدة الانتظار في `429` تُقرأ من `retryAfterSeconds` أو من ترويسة `Retry-After`.

<!-- schema: registerBodySchema -->
```json
{ "firstName": "أحمد", "lastName": "العلي", "phone": "0912345678", "password": "StrongPass123!" }
```

<!-- schema: verifyOtpBodySchema -->
```json
{ "phone": "0912345678", "otp": "123456" }
```

<!-- schema: loginBodySchema -->
```json
{ "phone": "0912345678", "password": "StrongPass123!" }
```

<!-- schema: authTokensSchema -->
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9.mock",
  "refreshToken": "eyJhbGciOiJIUzI1NiJ9.refresh",
  "user": { "id": 2, "phone": "0911111111", "firstName": "سامر", "lastName": "الحلبي", "role": "CUSTOMER" }
}
```

<!-- schema: resetPasswordBodySchema -->
```json
{ "phone": "0912345678", "otp": "123456", "newPassword": "NewStrongPass123!" }
```

<!-- schema: backendUserSchema -->
```json
{ "id": 2, "phone": "+963911111111", "fullName": "سامر الحلبي", "role": "CUSTOMER" }
```

<!-- schema: errorBodySchema -->
```json
{ "code": "OTP_RATE_LIMITED", "message": "طلبت رسائل كثيرة. انتظر قليلاً", "retryAfterSeconds": 900 }
```

<!-- schema: mePatchBodySchema -->
```json
{ "fullName": null }
```

### 3.2 الإعدادات العامة والكتالوج (C7، C44، G3، G4)

| الطريقة | المسار | المعاملات | الرد |
| --- | --- | --- | --- |
| GET | `/config/public` | — | الإعدادات العامة (أدناه) |
| GET | `/categories` | — | مصفوفة أقسام |
| GET | `/tools` | `search`، `categoryId`، `page`، `limit` | `{ items, total, totalPages }` من `ToolCard`، للأدوات `isActive = true` فقط |
| GET | `/tools/:id` | — | `ToolDetails`، أو `404 NOT_FOUND` لأداة غير مفعّلة |
| GET | `/packages` | — | مصفوفة باقات (بلا ترقيم) |
| GET | `/packages/:id` | — | باقة |

- **منذ 0.6 (2026-12-03، P10):** الأقسام والأدوات والباقات بشكل الخلفية المنشور (`khan-api`)، والأمثلة أدناه ردودها الفعلية بعد نزع غلاف `{ success, data }`. روابط الصور والفيديو نسبية (`uploads/...`). لا `protectionFee` لكل أداة: الحماية نسبة من الإيجار (`PROTECTION_FEE_PERCENT`، OQ-46). ولا `availability` بعد (OQ-37)، فلا تظهر شارة الحالة حتى ترسلها الخلفية.

- **مقترح جديد (0.4، OQ-37):** `ToolCard` و`ToolDetails` يحملان حقلاً اختيارياً `availability` بحالة الأداة **الآن**، يحسبها الخادم:
  - `AVAILABLE`: قطعة يمكن تسليمها الآن (حرة لإيجار يبدأ الآن، مع الفاصل C34).
  - `RENTED`: كل القطع القابلة للحجز مشغولة الآن. و`availableAt` (اختياري) أقرب وقت تتحرر فيه قطعة، بعد الفاصل. يُترك فارغاً إن لم يُعرف (تأخر عن الإرجاع).
  - `UNAVAILABLE`: لا قطعة قابلة للحجز (كلها `MAINTENANCE` أو `LOST`، C38).
- هذه الحالة **للعرض فقط**، ولا تغني عن فحص التوافر للموعد الذي يختاره الزبون في عرض السعر (C9). وإن لم يرسلها الخادم لا تُعرض شارة.
- `/config/public` يعرض **فقط** ما تحتاج الواجهة عرضه من env الخلفية (R13). لا يُرسل الفاصل ولا فترة السماح.

<!-- removed: configPublicSchema (no /config/public on the backend, OQ-54) -->
```json
{
  "customerCancelWindowMinutes": 15,
  "hq": { "lat": 33.5102, "lng": 36.2913, "addressText": "دمشق، المزة، شارع تجريبي" },
  "consultPhone": "0988000111",
  "maxAdvanceDays": 60,
  "minLeadMinutes": 60,
  "maxDuration": { "HOUR": 23, "DAY": 30 }
}
```

<!-- schema: categoryListSchema -->
```json
[
  { "id": 1, "name": "أدوات كهربائية", "description": null, "updatedAt": "2026-12-02T13:45:17.487Z", "createdAt": "2026-12-02T13:45:17.487Z" }
]
```

<!-- schema: toolListSchema -->
```json
{
  "items": [
    { "id": 1, "name": "منشار كهربائي", "hourlyPrice": 100, "dailyPrice": 300, "depositAmount": 1000, "technicianFee": 500, "category": { "id": 1, "name": "أدوات كهربائية" }, "images": [ { "id": 1, "imageUrl": "uploads/tools/images/7cf9ca08.png" } ] }
  ],
  "total": 1,
  "totalPages": 1
}
```

<!-- schema: toolDetailsSchema -->
```json
{
  "id": 1,
  "name": "منشار كهربائي",
  "hourlyPrice": 100,
  "dailyPrice": 300,
  "depositAmount": 1000,
  "technicianFee": 500,
  "description": null,
  "safetyVideoUrl": null,
  "category": { "id": 1, "name": "أدوات كهربائية" },
  "images": [ { "id": 1, "imageUrl": "uploads/tools/images/7cf9ca08.png", "isPrimary": true } ],
  "packageTools": [ { "quantity": 1, "package": { "id": 1, "name": "تنظيف شامل" } } ]
}
```

<!-- schema: packageSchema -->
```json
{
  "id": 1,
  "name": "تنظيف شامل",
  "description": "مكنسة ضغط، وآلة تلميع لتنظيف المنزل أو المحل.",
  "imageUrl": "uploads/packages/5d3b15a5.png",
  "hourlyPrice": 100,
  "dailyPrice": 500,
  "packageTools": [
    { "quantity": 1, "tool": { "id": 1, "name": "منشار كهربائي", "images": [ { "id": 1, "imageUrl": "uploads/tools/images/7cf9ca08.png" } ] } }
  ]
}
```

### 3.3 عرض السعر والحجز (C6، C9، C11، C14، C20، C34، C39، C46 إلى C52)

| الطريقة | المسار | الجسم | الرد | الأخطاء |
| --- | --- | --- | --- | --- |
| POST | `/bookings/quote` | `CheckoutInput` | `Quote` | `INVALID_SCHEDULE`، `LOCATION_REQUIRED`، `VALIDATION_ERROR` |
| POST | `/bookings` | `CheckoutInput` | `Booking` بحالة `CONFIRMED` (`201`) | `409 ITEM_UNAVAILABLE`، `USER_BANNED`، والسابقة |
| GET | `/bookings` | `scope=CURRENT│PAST`، `page` | قائمة مرقّمة من `BookingSummary` | — |
| GET | `/bookings/:id` | — | `Booking` (حجوزات المستخدم نفسه فقط) | `404`، `403` |
| POST | `/bookings/:id/cancel` | — | `Booking` بحالة `CANCELLED` | `422 CANCEL_WINDOW_EXPIRED`، `422 INVALID_STATE` |

- **عرض السعر لا يحجز شيئاً.** التوافر يُفحص فيه للعرض، ثم يُعاد فحصه وحساب كل شيء عند `POST /bookings` داخل معاملة ذرية (C9). الخادم لا يثق بأي رقم من الواجهة، والواجهة لا ترسل أرقاماً.
- `endTime` يحسبه الخادم من `startTime` و`duration` و`rentalType`.
- العنصر غير المتاح يُعاد في `Quote` بـ `available: false` (مع الفاصل، C34)، ولا يُرفض الطلب كله. الواجهة تمنع التأكيد ما دام فيه عنصر غير متاح.
- الباقة المتعذرة تُعاد بـ `split: true`، وأسطر أدواتها بـ `splitFromPackage: true` وأسعارها العادية (C14).
- `technicianRequested: true` يُنشئ طلب فني `OPEN` مع الحجز (C16، C42).
- `cancellableUntil` = `createdAt` + مهلة الإلغاء، و`canCancel` يحسبه الخادم. **الخادم هو الحكم** في الإلغاء (C39).
- `Booking.totals` و`payableAtHandover` محسوبة في الخادم ومرسلة، ولا تجمعها الواجهة.

<!-- schema: checkoutInputSchema -->
```json
{
  "items": [ { "kind": "TOOL", "id": 1 }, { "kind": "PACKAGE", "id": 1 } ],
  "rentalType": "DAY",
  "startTime": "2026-12-05T10:00:00+03:00",
  "duration": 2,
  "deliveryMethod": "DELIVERY",
  "returnMethod": "COLLECTION",
  "location": { "lat": 33.5201, "lng": 36.2766, "addressText": "المزرعة، بناء 12، الطابق 3" },
  "protectionSelected": true,
  "technicianRequested": true
}
```

عرض سعر لهذه السلة (أرقام اختبار):

<!-- schema: quoteSchema -->
```json
{
  "startTime": "2026-12-05T10:00:00+03:00",
  "endTime": "2026-12-07T10:00:00+03:00",
  "items": [
    { "kind": "TOOL", "refId": 1, "name": "مثقب", "available": true, "rent": 480, "deposit": 1000, "protectionFee": 50 },
    { "kind": "TOOL", "refId": 1, "name": "مثقب", "available": true, "fromPackageId": 1, "rent": 0, "deposit": 1000, "protectionFee": 50 },
    { "kind": "TOOL", "refId": 5, "name": "مفك كهربائي", "available": true, "fromPackageId": 1, "rent": 0, "deposit": 600, "protectionFee": 30 }
  ],
  "packages": [ { "id": 1, "name": "تركيب رفوف", "price": 700, "split": false } ],
  "delivery": { "distanceKm": 4.2, "deliveryAmount": 3000, "collectionAmount": 3000 },
  "technicianFee": 4000,
  "totals": { "rent": 1180, "deposits": 2600, "protection": 130, "delivery": 6000, "technician": 4000, "grandTotal": 13910 },
  "payableAtHandover": 13910
}
```

عرض سعر لباقة تعذرت إحدى أدواتها (C14): المثقب يُحسب منفرداً بسعره العادي، والمفك غير متاح:

<!-- schema: quoteSchema -->
```json
{
  "startTime": "2026-12-05T10:00:00+03:00",
  "endTime": "2026-12-07T10:00:00+03:00",
  "items": [
    { "kind": "TOOL", "refId": 1, "name": "مثقب", "available": true, "fromPackageId": 1, "splitFromPackage": true, "rent": 480, "deposit": 1000, "protectionFee": 0 },
    { "kind": "TOOL", "refId": 5, "name": "مفك كهربائي", "available": false, "fromPackageId": 1, "splitFromPackage": true, "rent": 320, "deposit": 600, "protectionFee": 0 }
  ],
  "packages": [ { "id": 1, "name": "تركيب رفوف", "price": 0, "split": true } ],
  "delivery": null,
  "technicianFee": null,
  "totals": { "rent": 480, "deposits": 1000, "protection": 0, "delivery": 0, "technician": 0, "grandTotal": 1480 },
  "payableAtHandover": 1480
}
```

نقترح ألا يدخل العنصر غير المتاح في الإجماليات. والواجهة على أي حال لا تسمح بالتأكيد قبل حذفه أو تغيير الموعد.

الأرقام الدقيقة في الأسطر (مثل غرامة 13.33 أدناه) تبقى كما هي، والتقريب لأقرب 5 يقع على مبالغ الدفع فقط (C33): غرامة الحجز 20 + 13.33 = 33.33، فتُقبض 35.

الحجز بعد الإرسال:

<!-- schema: bookingSchema -->
```json
{
  "id": 42,
  "code": "KH-1042",
  "status": "CONFIRMED",
  "rentalType": "DAY",
  "startTime": "2026-12-05T10:00:00+03:00",
  "endTime": "2026-12-07T10:00:00+03:00",
  "deliveryMethod": "DELIVERY",
  "returnMethod": "COLLECTION",
  "delivery": {
    "addressText": "المزرعة، بناء 12، الطابق 3",
    "lat": 33.5201,
    "lng": 36.2766,
    "deliveryAmount": 3000,
    "collectionAmount": 3000,
    "driverName": null,
    "driverPhone": null
  },
  "items": [
    { "id": 101, "toolId": 1, "toolName": "مثقب", "priceAtBooking": 480, "depositAmountAtBooking": 1000, "protectionFeeAtBooking": 50 },
    { "id": 102, "toolId": 1, "toolName": "مثقب", "fromPackageId": 1, "priceAtBooking": 0, "depositAmountAtBooking": 1000, "protectionFeeAtBooking": 50 },
    { "id": 103, "toolId": 5, "toolName": "مفك كهربائي", "fromPackageId": 1, "priceAtBooking": 0, "depositAmountAtBooking": 600, "protectionFeeAtBooking": 30 }
  ],
  "packages": [ { "id": 1, "name": "تركيب رفوف", "price": 700 } ],
  "technicianRequest": { "id": 9, "status": "OPEN" },
  "totals": { "rent": 1180, "deposits": 2600, "protection": 130, "delivery": 6000, "technician": 4000, "grandTotal": 13910 },
  "payableAtHandover": 13910,
  "cancellableUntil": "2026-11-30T12:15:00+03:00",
  "canCancel": true,
  "cancelReason": null,
  "cancelledAt": null,
  "createdAt": "2026-11-30T12:00:00+03:00"
}
```

بعد الإرجاع، يحمل كل سطر نتيجته (P5.2):

<!-- schema: bookingItemSchema -->
```json
{
  "id": 101,
  "toolId": 1,
  "toolName": "مثقب",
  "priceAtBooking": 480,
  "depositAmountAtBooking": 1000,
  "protectionFeeAtBooking": 50,
  "handoverAt": "2026-12-05T10:20:00+03:00",
  "actualReturnTime": "2026-12-07T11:20:00+03:00",
  "damageLevel": "MINOR",
  "lateFee": 20,
  "depositRefund": 1000
}
```

<!-- schema: bookingListSchema -->
```json
{
  "items": [
    { "id": 42, "code": "KH-1042", "status": "CONFIRMED", "rentalType": "DAY", "startTime": "2026-12-05T10:00:00+03:00", "endTime": "2026-12-07T10:00:00+03:00", "itemCount": 3, "payableAtHandover": 13910 }
  ],
  "page": 1,
  "pageSize": 12,
  "total": 1
}
```

<!-- schema: errorBodySchema -->
```json
{ "code": "ITEM_UNAVAILABLE", "message": "المثقب لم يعد متاحاً في هذا الموعد", "fields": { "items.0": "غير متاح" } }
```

### 3.4 الفني (C1، C16 إلى C18، C68، G6، G7)

| الطريقة | المسار | الرد | الأخطاء |
| --- | --- | --- | --- |
| GET | `/technician/requests/open` | مصفوفة طلبات `OPEN` لم يحن موعد بدايتها (OQ-28) | — |
| POST | `/technician/requests/:id/accept` | `VisitDetails` | `409 REQUEST_ALREADY_TAKEN`، `422 OWN_BOOKING`، `422 INVALID_STATE` |
| GET | `/technician/visits?scope=UPCOMING│PAST&page=` | قائمة مرقّمة | — |
| GET | `/technician/visits/:id` | `VisitDetails` (زيارات الفني نفسه فقط) | `404` |
| POST | `/technician/visits/:id/complete` | `VisitDetails` بحالة `COMPLETED` | `422 INVALID_STATE` |

- **الطلب المفتوح لا يحمل رقم الزبون ولا عنوانه (G7).** المخطط `openRequestSchema` صارم: أي حقل إضافي يفشل الاختبار. `areaHint` اختياري (مثل اسم المنطقة) إن رأت الخلفية ذلك مناسباً.
- القبول تحديث ذري ينجح فقط إن كانت الحالة ما زالت `OPEN` (C1).
- لا نقطة نهاية لإلغاء الفني (C18).

<!-- schema: openRequestListSchema -->
```json
[
  {
    "id": 9,
    "bookingCode": "KH-1042",
    "startTime": "2026-12-05T10:00:00+03:00",
    "endTime": "2026-12-07T10:00:00+03:00",
    "areaHint": "المزرعة",
    "tools": [ { "id": 1, "name": "مثقب" }, { "id": 5, "name": "مفك كهربائي" } ],
    "technicianFee": 4000
  }
]
```

<!-- schema: visitDetailsSchema -->
```json
{
  "id": 9,
  "bookingCode": "KH-1042",
  "address": "المزرعة، بناء 12، الطابق 3",
  "lat": 33.5201,
  "lng": 36.2766,
  "startTime": "2026-12-05T10:00:00+03:00",
  "tools": [ { "id": 1, "name": "مثقب" } ],
  "customerPhone": "0911111111",
  "status": "ACCEPTED",
  "acceptedAt": "2026-11-30T12:05:00+03:00",
  "completedAt": null
}
```

<!-- schema: errorBodySchema -->
```json
{ "code": "REQUEST_ALREADY_TAKEN", "message": "أخذ فني آخر هذا الطلب" }
```

### 3.5 صاحب الأداة (C59، C62، G8)

| الطريقة | المسار | الرد |
| --- | --- | --- |
| GET | `/owner/units` | قطع المالك نفسه فقط |
| GET | `/owner/earnings` | `{ pendingTotal, items }` |

- الربح يُنشأ عند تأكيد التسليم (`ACTIVE`)، لا عند الإرجاع (C62).
- `pendingTotal` يحسبه الخادم.

<!-- schema: ownerUnitListSchema -->
```json
[ { "unitId": 3, "code": "SAW-01", "toolName": "منشار دائري", "status": "RENTED", "rentalsCount": 7 } ]
```

<!-- schema: ownerEarningsSchema -->
```json
{
  "pendingTotal": 240,
  "items": [
    { "id": 1, "bookingCode": "KH-1050", "toolName": "منشار دائري", "amount": 240, "status": "PENDING", "createdAt": "2026-12-01T10:15:00+03:00", "paidAt": null },
    { "id": 2, "bookingCode": "KH-1031", "toolName": "منشار دائري", "amount": 120, "status": "PAID", "createdAt": "2026-11-20T09:00:00+03:00", "paidAt": "2026-11-25T14:00:00+03:00" }
  ]
}
```

### 3.6 الأدمن: العمليات (P6)

| الطريقة | المسار | الجسم | الرد | المرجع |
| --- | --- | --- | --- | --- |
| GET | `/admin/dashboard` | — | أقسام لوحة اليوم | C17، C28، C29، C38 |
| GET | `/admin/bookings` | `status`، `from`، `to`، `code`، `phone`، `page` | قائمة مرقّمة | — |
| GET | `/admin/bookings/:id` | — | `AdminBooking` | — |
| PUT | `/admin/bookings/:id/driver` | `{ driverName, driverPhone }` | `AdminBooking` | C58 |
| POST | `/admin/bookings/:id/handover/preview` | `{ items: [{ bookingItemId, unitId? }] }` | معاينة التسليم | C3، C21، OQ-01 |
| POST | `/admin/bookings/:id/handover` | `{ items: [{ bookingItemId, unitId?, imageId, notes? }], confirmCashReceived: true }` | `AdminBooking` بحالة `ACTIVE` | C5، C62، C69، OQ-26 |
| POST | `/admin/bookings/:id/return/preview` | `{ items: [{ bookingItemId, actualReturnTime, damageLevel }] }` | معاينة الإرجاع | §2.4، §2.5 |
| POST | `/admin/bookings/:id/return` | `{ items: [{ bookingItemId, actualReturnTime, damageLevel, imageId, notes? }], confirmSettlement: true }` | `{ booking, affectedBookings? }` بحالة `RETURNED` | C23، C36، C53، C56، OQ-23 |
| POST | `/admin/bookings/:id/cancel` | `{ reason }` | `AdminBooking` بحالة `CANCELLED` | C41، C42، C45 |
| POST | `/admin/bookings/:id/no-show` | — | `AdminBooking` بحالة `NO_SHOW` | C40، C41 |
| GET | `/admin/technician-requests` | `status` (ومنها `UNFULFILLED` المحسوبة)، `page` | قائمة مرقّمة | C17 |
| POST | `/admin/technician-requests/:id/payout` | — | `{ payment }` بنوع `TECHNICIAN_PAYOUT` | C22، C64 |

- **انتقالات الحالة** (يرفض الخادم غيرها بـ `422 INVALID_STATE`): التسليم والإلغاء وعدم الحضور من `CONFIRMED` فقط، والإرجاع من `ACTIVE` فقط. والسائق مع `DELIVERY` أو `COLLECTION` فقط.
- التسليم يتطلب `imageId` لكل سطر (C69)، والإرجاع كذلك. الصور تُرفع أولاً عبر `POST /media`.
- `actualReturnTime` في الإرجاع قد يكون أبكر من الآن (C56)، ولا يُقبل قبل `handoverAt`.
- `reason` في الإلغاء: `TOOL_UNAVAILABLE` أو `DELIVERY_NOT_POSSIBLE` أو `CUSTOMER_REQUEST`. وأي إلغاء يحوّل طلب الفني المرتبط إلى `CANCELLED` في الخطوة نفسها (C42).
- صرف مستحق الفني لطلب `COMPLETED` فقط، ومرة واحدة (`409 ALREADY_PAID`). المبلغ يحسبه الخادم (`technicianFee × commissionRateAtBooking` مقرّباً لأقرب 5).

<!-- schema: handoverPreviewSchema -->
```json
{
  "items": [
    { "bookingItemId": 101, "toolName": "مثقب", "unitId": 1, "unitCode": "DRL-01", "unitOptions": [ { "id": 1, "code": "DRL-01" }, { "id": 2, "code": "DRL-02" } ] },
    { "bookingItemId": 103, "toolName": "مفك كهربائي", "unitId": 6, "unitCode": "SCR-01" }
  ],
  "payments": [
    { "type": "RENT", "amount": 1180 },
    { "type": "DEPOSIT", "amount": 2600 },
    { "type": "PROTECTION_FEE", "amount": 130 },
    { "type": "DELIVERY_FEE", "amount": 3000 },
    { "type": "COLLECTION_FEE", "amount": 3000 },
    { "type": "TECHNICIAN_FEE", "amount": 4000 }
  ],
  "payableAtHandover": 13910
}
```

<!-- schema: handoverBodySchema -->
```json
{
  "items": [
    { "bookingItemId": 101, "unitId": 2, "imageId": 501, "notes": "خدش قديم على المقبض" },
    { "bookingItemId": 102, "imageId": 502 },
    { "bookingItemId": 103, "imageId": 503 }
  ],
  "confirmCashReceived": true
}
```

معاينة إرجاع على مثال `requirements.md` §2.5 (يومي 240، تأخر ساعة و20 دقيقة، ضرر بسيط مع حماية):

<!-- schema: returnPreviewSchema -->
```json
{
  "items": [
    { "bookingItemId": 101, "toolName": "مثقب", "actualReturnTime": "2026-12-07T11:20:00+03:00", "lateMinutes": 80, "lateFee": 20, "damageLevel": "MINOR", "depositAmount": 1000, "depositRefund": 1000 },
    { "bookingItemId": 103, "toolName": "مفك كهربائي", "actualReturnTime": "2026-12-07T11:20:00+03:00", "lateMinutes": 80, "lateFee": 13.33, "damageLevel": "MAJOR", "depositAmount": 600, "depositRefund": 0 }
  ],
  "payments": [ { "type": "LATE_FEE", "amount": 35 }, { "type": "DEPOSIT_REFUND", "amount": 1000 } ],
  "lateFeeToCollect": 35,
  "depositToRefund": 1000
}
```

<!-- schema: returnBodySchema -->
```json
{
  "items": [
    { "bookingItemId": 101, "actualReturnTime": "2026-12-07T11:20:00+03:00", "damageLevel": "MINOR", "imageId": 601 },
    { "bookingItemId": 103, "actualReturnTime": "2026-12-07T11:20:00+03:00", "damageLevel": "MAJOR", "imageId": 602, "notes": "كسر في البطارية" }
  ],
  "confirmSettlement": true
}
```

<!-- schema: driverBodySchema -->
```json
{ "driverName": "أبو أحمد", "driverPhone": "0977123456" }
```

<!-- schema: adminCancelBodySchema -->
```json
{ "reason": "DELIVERY_NOT_POSSIBLE" }
```

<!-- schema: adminDashboardSchema -->
```json
{
  "todayHandovers": [
    { "bookingId": 42, "code": "KH-1042", "status": "CONFIRMED", "customerName": "سامر", "customerPhone": "0911111111", "startTime": "2026-12-05T10:00:00+03:00", "endTime": "2026-12-07T10:00:00+03:00", "deliveryMethod": "DELIVERY", "returnMethod": "COLLECTION" }
  ],
  "todayReturns": [],
  "overdue": [],
  "endingSoon": [],
  "affectedBookings": [
    { "bookingId": 1, "code": "KH-1001", "status": "CONFIRMED", "customerName": "سامر", "customerPhone": "0911111111", "startTime": "2026-12-03T10:00:00+03:00", "endTime": "2026-12-04T10:00:00+03:00", "deliveryMethod": "PICKUP", "returnMethod": "SELF", "note": "القطعة LAD-01 في الصيانة" }
  ],
  "unfulfilledTechRequests": []
}
```

<!-- schema: adminTechRequestListSchema -->
```json
{
  "items": [
    {
      "id": 9,
      "bookingId": 42,
      "bookingCode": "KH-1042",
      "status": "COMPLETED",
      "startTime": "2026-12-05T10:00:00+03:00",
      "technician": { "id": 5, "fullName": "خالد", "phone": "0944444444" },
      "technicianFee": 4000,
      "commissionRateAtBooking": 60,
      "payoutAmount": 2400,
      "paidOut": false,
      "acceptedAt": "2026-11-30T12:05:00+03:00",
      "completedAt": "2026-12-05T12:00:00+03:00"
    }
  ],
  "page": 1,
  "pageSize": 12,
  "total": 1
}
```

### 3.7 الأدمن: الإدارة (P7)

| الطريقة | المسار | الجسم أو المعاملات | الرد | المرجع |
| --- | --- | --- | --- | --- |
| GET / POST | `/admin/tools` | `q`، `categoryId`، `isActive`، `page` / `AdminToolBody` | قائمة / أداة | C2، C19 |
| GET / PUT / DELETE | `/admin/tools/:id` | `AdminToolBody` | أداة | — |
| POST / DELETE / PATCH | `/admin/tools/:id/images`، `/admin/tools/:id/images/:imageId` | `multipart` / `{ isPrimary: true }` | أداة | G4 |
| GET / POST | `/admin/tools/:id/units` | `UnitBody` | مصفوفة قطع / قطعة | C2، C25 |
| PUT | `/admin/units/:id` | `UnitBody` | قطعة | C38 |
| GET | `/admin/units/:id/affected-bookings` | — | الحجوزات المستقبلية `CONFIRMED` على القطعة | C38 |
| GET / POST / PUT / DELETE | `/admin/packages`، `/admin/packages/:id` | `AdminPackageBody` | باقة، أو `422 PACKAGE_OWNER_TOOL` | C11، C12 |
| GET / POST / PUT / DELETE | `/admin/categories`، `/admin/categories/:id` | `{ name, description }` | قسم | — |
| GET / POST | `/admin/users` | `role`، `q`، `page` / `{ phone, fullName, role, password }` | قائمة / مستخدم | C2، C40، G9 |
| GET | `/admin/users/:id` | — | مستخدم مع `noShowCount` | C40 |
| PUT | `/admin/users/:id/ban` | `{ isBanned }` | مستخدم | C43 |
| GET | `/admin/owner-earnings` | `ownerId`، `status`، `page` | قائمة مرقّمة | C59 |
| POST | `/admin/owner-earnings/payout` | `{ earningIds }` | `{ paidCount, payment }`، أو `409 ALREADY_PAID` | C59 |
| GET | `/admin/payments` | `from`، `to`، `type`، `page` | قائمة مرقّمة | C21 |
| GET / PUT | `/admin/settings` | الإعدادات الثلاثة | الإعدادات | C65، C66 |
| POST | `/media` | `multipart/form-data` بحقل `file` | `{ id, url }` | C69 |

- كل مبالغ الأدمن من مضاعفات 5، والنسب أعداد صحيحة من 0 إلى 100 (C65، C66). المخالف: `422 AMOUNT_NOT_MULTIPLE_OF_5` أو `VALIDATION_ERROR`.
- حالة القطعة يدوياً: `AVAILABLE` أو `MAINTENANCE` أو `LOST` فقط. `RENTED` يضبطها التسليم وحده.
- تحويل قطعة إلى `MAINTENANCE` أو `LOST` **لا يلغي أي حجز** (C38).
- الإعدادات ثلاثة فقط. الفاصل والسماح ومهلة الإلغاء والمقر في env الخلفية (C66).
- صرف الأرباح تحويل ذري `PENDING` ← `PAID` يمنع التكرار (C59).
- صور الأدوات وصور الفحص: نقترح حداً أقصى 5 ميغابايت للملف، و`image/jpeg` و`image/png` و`image/webp`. والواجهة تضغط الصور قبل الرفع إلى نحو 1 ميغابايت.

<!-- schema: adminToolBodySchema -->
```json
{
  "name": "مثقب",
  "description": "مثقب كهربائي للخرسانة والخشب والمعدن.",
  "categoryId": 1,
  "hourlyPrice": 15,
  "dailyPrice": 240,
  "depositAmount": 1000,
  "protectionFee": 50,
  "technicianFee": 1500,
  "safetyVideoUrl": null,
  "isActive": true
}
```

<!-- schema: unitBodySchema -->
```json
{ "code": "SAW-01", "status": "MAINTENANCE", "ownerId": 4, "ownerCommissionRate": 40 }
```

<!-- schema: affectedBookingListSchema -->
```json
[
  { "bookingId": 1, "code": "KH-1001", "status": "CONFIRMED", "startTime": "2026-12-03T10:00:00+03:00", "endTime": "2026-12-04T10:00:00+03:00", "customerName": "سامر", "customerPhone": "0911111111" }
]
```

<!-- schema: adminPackageBodySchema -->
```json
{ "name": "تركيب رفوف", "description": null, "imageUrl": null, "hourlyPrice": 20, "dailyPrice": 350, "toolIds": [1, 5] }
```

<!-- schema: adminUserCreateBodySchema -->
```json
{ "phone": "0955555555", "fullName": "مازن", "role": "TECHNICIAN", "password": "Khan1234" }
```

<!-- schema: adminUserSchema -->
```json
{ "id": 3, "phone": "0922222222", "fullName": "هادي", "role": "CUSTOMER", "isBanned": false, "noShowCount": 2, "createdAt": "2026-10-31T10:00:00+03:00" }
```

<!-- schema: earningsPayoutBodySchema -->
```json
{ "earningIds": [1, 4, 7] }
```

<!-- schema: earningsPayoutResponseSchema -->
```json
{
  "paidCount": 3,
  "payment": { "id": 77, "bookingId": null, "recipientUserId": 4, "recipientName": "ليلى", "type": "OWNER_PAYOUT", "amount": 600, "createdByAdminId": 1, "createdByAdminName": "مدير النظام", "createdAt": "2026-12-10T13:00:00+03:00" }
}
```

<!-- schema: paymentListSchema -->
```json
{
  "items": [
    { "id": 70, "bookingId": 42, "bookingCode": "KH-1042", "recipientUserId": null, "type": "RENT", "amount": 1180, "createdByAdminId": 1, "createdAt": "2026-12-05T10:25:00+03:00" },
    { "id": 76, "bookingId": 42, "bookingCode": "KH-1042", "recipientUserId": 5, "recipientName": "خالد", "type": "TECHNICIAN_PAYOUT", "amount": 2400, "createdByAdminId": 1, "createdAt": "2026-12-06T09:00:00+03:00" }
  ],
  "page": 1,
  "pageSize": 12,
  "total": 2
}
```

<!-- schema: settingsSchema -->
```json
{ "technicianCommissionRate": 60, "pricePerKm": 500, "minimumDeliveryFee": 3000, "updatedAt": "2026-11-01T09:00:00+03:00" }
```

<!-- schema: mediaSchema -->
```json
{ "id": 501, "url": "https://cdn.khan.example/inspections/501.jpg" }
```

---

## 4. رموز الأخطاء

| الرمز | HTTP | متى | المرجع |
| --- | --- | --- | --- |
| `VALIDATION_ERROR` | 422 | حقول غير صالحة، مع `fields` | — |
| `UNAUTHORIZED` | 401 | رمز غائب أو منتهٍ | — |
| `FORBIDDEN` | 403 | الدور لا يسمح | — |
| `NOT_FOUND` | 404 | مورد غير موجود أو لا يخص المستخدم | — |
| `USER_BANNED` | 403 | مستخدم محظور يدخل أو يطلب أي شيء | C43 |
| `PHONE_ALREADY_REGISTERED` | 409 | تسجيل برقم موجود | C67 |
| `INVALID_CREDENTIALS` | 401 | رقم أو كلمة سر خاطئة (على `/auth/login` فقط) | — |
| `OTP_INVALID` | 422 | كود خاطئ | G11 |
| `OTP_EXPIRED` | 422 | كود أو `otpToken` منتهٍ | G11 |
| `OTP_ATTEMPTS_EXCEEDED` | 429 | تجاوز المحاولات | G11 |
| `OTP_RATE_LIMITED` | 429 | تجاوز حد الرسائل، مع `retryAfterSeconds` | G11 |
| `ITEM_UNAVAILABLE` | 409 | أداة غير متاحة في الفترة (مع الفاصل) أو أُخذت لحظة الإرسال | C9، C34 |
| `INVALID_SCHEDULE` | 422 | موعد في الماضي، أو خارج الحدود، أو مدة غير صالحة | OQ-18، OQ-27 |
| `LOCATION_REQUIRED` | 422 | توصيل أو استلام بلا إحداثيات | C51 |
| `CANCEL_WINDOW_EXPIRED` | 422 | إلغاء الزبون بعد المهلة | C39 |
| `INVALID_STATE` | 422 أو 409 | فعل لا يناسب الحالة الحالية، أو تغيّرت المبالغ منذ المعاينة (409) | §1.2، OQ-26 |
| `AMOUNT_NOT_MULTIPLE_OF_5` | 422 | مبلغ ليس من مضاعفات 5 | C32 |
| `REFUND_EXCEEDS_DEPOSIT` | 422 | استرداد أكبر من الوديعة المحصّلة (حارس داخلي في الخلفية) | C21 |
| `PACKAGE_OWNER_TOOL` | 422 | باقة فيها أداة مالك | C12 |
| `REQUEST_ALREADY_TAKEN` | 409 | فني ثانٍ يقبل الطلب | C1 |
| `OWN_BOOKING` | 422 | فني يقبل طلباً لحجز أنشأه | C68 |
| `ALREADY_PAID` | 409 | صرف أرباح أو مستحق فني مدفوع | C59 |

---

## 5. قيم الـ enum

| الحقل | القيم |
| --- | --- |
| `User.role` | `CUSTOMER`، `OWNER`، `TECHNICIAN`، `ADMIN` |
| `Booking.status` | `CONFIRMED`، `ACTIVE`، `RETURNED`، `CANCELLED`، `NO_SHOW` |
| `Booking.cancelReason` | `CUSTOMER_REQUEST`، `TOOL_UNAVAILABLE`، `NO_SHOW`، `DELIVERY_NOT_POSSIBLE` |
| `Booking.rentalType` | `HOUR`، `DAY` |
| `Booking.deliveryMethod` | `PICKUP`، `DELIVERY` |
| `Booking.returnMethod` | `SELF`، `COLLECTION` |
| `ToolUnit.status` | `AVAILABLE`، `RENTED`، `MAINTENANCE`، `LOST` |
| `BookingItem.damageLevel` | `NONE`، `MINOR`، `MAJOR` |
| `TechnicianAssignment.status` | `OPEN`، `ACCEPTED`، `COMPLETED`، `CANCELLED`، و`UNFULFILLED` محسوبة لا تُخزَّن |
| `OwnerEarning.status` | `PENDING`، `PAID` |
| `Payment.type` | `RENT`، `DEPOSIT`، `DEPOSIT_REFUND`، `LATE_FEE`، `TECHNICIAN_FEE`، `TECHNICIAN_PAYOUT`، `OWNER_PAYOUT`، ومقترح: `PROTECTION_FEE`، `DELIVERY_FEE`، `COLLECTION_FEE` |
| `purpose` (OTP) | `REGISTER`، `RESET` |

---

## 6. سجل التغييرات

| الإصدار | التاريخ | التغيير |
| --- | --- | --- |
| 0.1 | 2026-11-30 | الإصدار الأول من `CLAUDE.md` §6، مع القرارات المؤقتة في القسم 2 |
| 0.3 | 2026-11-30 | P2: إضافة `POST /auth/logout` (OQ-33) |
| 0.5 | 2026-12-02 | §3.1: المصادقة على عقد الخلفية (Postman): التسجيل قبل الكود، والاستعادة بلا تحقق منفصل، و`refreshToken`، و`/users/me` و`PATCH /users` (OQ-38، OQ-39، OQ-44) |
| 0.4 | 2026-12-01 | §3.2: حقل اختياري `availability` في `ToolCard` و`ToolDetails` بحالة الأداة الآن (OQ-37، قرار مديرة المشروع) |
| 0.2 | 2026-11-30 | P2: ملاحظات المصادقة في §3.1 (رموز `201`، و`Retry-After`، وإنهاء الجلسات عند تغيير كلمة السر، ومعنى `401` على `/auth/*`). لا تغيير في الأشكال |
