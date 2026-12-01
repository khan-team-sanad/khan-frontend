# Khan — مخطط قاعدة البيانات (ERD) كما سلّمه فريق الخلفية

> نُقل من الصورة `khan.drawio.png` (2026-11-29) حرفياً، الحقول والأنواع والمفاتيح كما ظهرت.
> **أسماء الحقول النهائية يحددها فريق الخلفية.** الواجهة لا تعتمد على هذا الشكل مباشرة: كل رد يمر عبر mapper (انظر `CLAUDE.md` §5).
> الملاحظات في آخر الملف فروق بين المخطط ووثيقة المتطلبات، ومسجّلة أسئلة مفتوحة.

## الكيانات

### User
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| string | fullName | |
| string | phone | UK |
| string | passwordHash | |
| enum | role | |
| boolean | isBanned | |
| datetime | createdAt | |

### Category
| int | id | PK |
| --- | --- | --- |
| string | name | UK |
| string | description | |
| datetime | updatedAt | |

### Tool (الموديل)
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| string | name | |
| string | description | |
| int | categoryId | FK → Category |
| int | hourlyPrice | |
| int | dailyPrice | |
| int | depositAmount | |
| int | protectionFee | |
| string | safetyVideoUrl | |
| datetime | createdAt | |
| datetime | updatedAt | |
| boolean | isActive | |
| int | technicianFee | |

### ToolImage
| int | id | PK |
| --- | --- | --- |
| int | toolId | FK → Tool |
| string | imageUrl | |
| boolean | isPrimary | |

### ToolUnit (القطعة)
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | toolId | FK → Tool |
| string | code | UK |
| enum | status | |
| int | ownerId | FK → User |
| decimal | ownerCommissionRate | |
| datetime | createdAt | |

### Package
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| string | name | |
| string | description | |
| string | imageUrl | |
| int | hourlyPrice | |
| int | dailyPrice | |
| datetime | createdAt | |
| datetime | updatedAt | |

### PackageTool
| int | packageId | PK, FK → Package |
| --- | --- | --- |
| int | toolId | PK, FK → Tool |

### Booking
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| string | code | UK |
| int | customerId | FK → User |
| enum | status | |
| enum | rentalType | |
| datetime | startTime | |
| datetime | endTime | |
| enum | deliveryMethod | |
| enum | returnMethod | |
| datetime | cancelledAt | |
| enum | cancelReason | |
| int | cancelledByUserId | FK → User |
| datetime | createdAt | |

### BookingItem
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | bookingId | FK → Booking |
| int | toolId | FK → Tool |
| int | toolUnitId | FK → ToolUnit، Nullable |
| int | packageId | FK → Package |
| int | hourlyPriceAtBooking | |
| int | dailyPriceAtBooking | |
| int | priceAtBooking | |
| int | depositAmountAtBooking | |
| int | protectionFeeAtBooking | |
| enum | damageLevel | |
| datetime | actualReturnTime | |

### BookingPackage
| int | id | PK |
| --- | --- | --- |
| int | bookingId | FK → Booking |
| int | packageId | FK → Package |
| int | packagePriceAtBooking | |

### BookingDelivery
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | bookingId | FK → Booking |
| string | addressText | |
| decimal | latitude | |
| decimal | longitude | |
| int | deliveryAmount | |
| int | collectionAmount | |
| string | driverName | |
| string | driverPhone | |

### TechnicianAssignment
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | bookingId | FK → Booking |
| int | technicianId | FK → User |
| int | technicianFee | |
| decimal | commissionRateAtBooking | |
| enum | status | |
| datetime | acceptedAt | |
| datetime | completedAt | |
| datetime | createdAt | |

### Payment
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | bookingId | FK → Booking |
| int | recipientUserId | FK → User |
| enum | type | |
| int | amount | |
| int | createdByAdminId | FK → User |
| datetime | createdAt | |

### Inspection
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | bookingItemId | FK → BookingItem |
| string | handoverImageUrl | |
| string | handoverNotes | |
| int | handoverAdminId | FK → User |
| datetime | handoverAt | |
| string | returnImageUrl | |
| string | returnNotes | |
| int | returnAdminId | FK → User |
| datetime | returnAt | |

### OwnerEarning
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| int | id | PK |
| int | ownerId | FK → User |
| int | bookingItemId | FK → BookingItem |
| int | amount | |
| decimal | commissionRateAtBooking | |
| enum | status | |
| datetime | paidAt | |
| datetime | createdAt | |

### Setting
| النوع | الحقل | المفتاح |
| --- | --- | --- |
| string | key | PK |
| int | value | |
| datetime | updatedAt | |
| int | updatedByAdminId | FK → User |

## العلاقات (كما في المخطط)

- Category 1 ── 0..n Tool («categorizes»)
- Tool 1 ── 0..n ToolImage («has»)، Tool 1 ── 0..n ToolUnit («has copies»)
- User 1 ── 0..n ToolUnit («owns»)
- Tool 1 ── 0..n PackageTool ── n..1 Package («in package» / «includes»)
- User 1 ── 0..n Booking («books / cancels»)
- Booking 1 ── 0..n BookingItem («items»)، و0..n BookingPackage («packages»)، و0..1 BookingDelivery («delivery»)، و0..n TechnicianAssignment («technician»)، و0..n Payment («payments»)
- BookingItem n..1 Tool («tool»)، n..0..1 ToolUnit («unit»)، n..0..1 Package («from package»)
- BookingItem 1 ── 0..1 Inspection («inspection»)، 1 ── 0..1 OwnerEarning («earning»)
- User 1 ── 0..n TechnicianAssignment («assigned»)، Payment («pays / receives»)، Inspection («inspects»)، OwnerEarning («earns»)، Setting («updates»)

## فروق بين المخطط ووثيقة المتطلبات (أسئلة مفتوحة، انظر `CLAUDE.md` §8.5)

| # | الفرق | المرجع |
| --- | --- | --- |
| 1 | الوثيقة: «كل صف في `Tool` قطعة واحدة». المخطط: `Tool` موديل بأسعار، و`ToolUnit` قطعة بكود ومالك ونسبة | §2.1، C12، C60 |
| 2 | الوثيقة: `ownerId` و`ownerCommissionRate` على `Tool`. المخطط: على `ToolUnit`، والأسعار على `Tool`. فكيف يُسعّر الأدمن أداة المالك منفردة؟ | C2، C60 |
| 3 | لا مكان لحفظ كود OTP (جدول أو كاش) | C67 |
| 4 | الوثيقة: `cancelledByAdminId`. المخطط: `cancelledByUserId` | §2.6 |
| 5 | `NO_SHOW` مرة حالة حجز (C41) ومرة سبب إلغاء (C45). ولا مكان لعداد عدم الحضور | C40، C41، C45 |
| 6 | أنواع `Payment` لا تشمل الحماية ولا التوصيل والاستلام، مع أنها تُقبض نقداً | §2.3، C46 |
| 7 | `Payment.bookingId` يجب أن يقبل الفراغ في دفعات الأصحاب | C21 |
| 8 | لا رقم هاتف لـ «الفني المعتمد» المعروض للاستشارة في صفحة الأداة | C7 |
| 9 | `Tool.technicianFee` على الأداة، والوثيقة تقول الأدمن يحدده. هل هو لكل أداة؟ وكيف يُحسب لحجز فيه عدة أدوات؟ | C19 |
| 10 | قيم الـ enum غير مذكورة لـ `Booking.status` و`ToolUnit.status` و`TechnicianAssignment.status` و`rentalType` | — |
| 11 | لا حقل لنص إرشادات الاستعمال، فقط `safetyVideoUrl` | — |
| 12 | `Setting.value` عدد صحيح فقط | C66 |
