# طراحی دیتابیس خانه‌نما (پیشنهاد فاز ۰)

## ERD

```mermaid
erDiagram
  User ||--o{ UserRole : has
  Role ||--o{ UserRole : grants
  Role ||--o{ RolePermission : has
  Permission ||--o{ RolePermission : in
  User ||--o{ Session : owns
  User ||--o{ OtpRecord : requests
  User ||--o| AgentProfile : "may be"
  Agency ||--o{ AgentProfile : employs
  User ||--o{ Property : owns
  AgentProfile ||--o{ Property : lists
  Property ||--o{ PropertyImage : has
  Property ||--o{ PropertyAmenity : has
  Property }o--|| Location : in
  Province ||--o{ City : has
  City ||--o{ Neighborhood : has
  Location }o--|| Neighborhood : in
  User ||--o{ Favorite : saves
  Property ||--o{ Favorite : saved
  User ||--o{ SavedSearch : defines
  User ||--o{ PriceEvaluationRequest : submits
  PriceEvaluationRequest ||--o| PriceEvaluationReport : produces
  PriceEvaluationReport ||--o{ ComparableProperty : cites
  Property ||--o{ AvailabilitySlot : offers
  AvailabilitySlot ||--o| Appointment : booked_by
  User ||--o{ Appointment : requests
  User ||--o{ Review : writes
  AgentProfile ||--o{ Review : receives
  User ||--o{ Report : files
  User ||--o{ Notification : receives
  User ||--o{ AuditLog : acts
  Property ||--o{ PriceSnapshot : tracks
```

## جداول و قیود کلیدی

| جدول | نکات |
|---|---|
| `User` | `phone` یکتا (E.164)، `status`، `createdAt`; داده شخصی حداقلی |
| `Role` / `Permission` / `UserRole` / `RolePermission` | نقش‌ها: `USER, OWNER, AGENT, MODERATOR, ADMIN`; Moderator و Admin Permissionهای جدا دارند |
| `Session` | `tokenHash`، `expiresAt`، `userId`، `ip/ua` هش‌شده |
| `OtpRecord` | `phone`، `codeHash`، `expiresAt`، `attempts`، `consumedAt` |
| `Agency`, `AgentProfile` | `verificationStatus` (`NONE/PENDING/VERIFIED/REJECTED`) — فقط `VERIFIED` نشان تأیید می‌گیرد |
| `Province, City, Neighborhood, Location` | `Location`: lat/lng دقیق (خصوصی) + lat/lng تقریبی (عمومی) + `geography` در PostGIS؛ سازگار با گسترش بین‌المللی با `countryCode` |
| `Property` | `transactionType` (`SALE, RENT, FULL_DEPOSIT`)، `askingPrice`, `deposit`, `monthlyRent` (BigInt تومان)، `area`, `bedrooms`, `age`, `floor`, `totalFloors`, parking/elevator/storage، `status` (`DRAFT, SUBMITTED, NEEDS_INFO, APPROVED, REJECTED, PUBLISHED, EXPIRED`)؛ CHECK: فیلدهای قیمت متناسب با نوع معامله |
| `PropertyImage` | `storageKey`, `variants`, `sortOrder`, `mime`, `size` |
| `PriceSnapshot` | تاریخچه‌ی واقعی قیمت برای تحلیل روند (بدون ساخت داده‌ی جعلی) |
| `Favorite` | یکتا `(userId, propertyId)` |
| `SavedSearch` | فیلترها به JSON |
| `PriceEvaluationRequest/Report/ComparableProperty` | وضعیت‌ها، `dataQuality`، توضیح ناظر، `source` (`URL/MANUAL`) |
| `AvailabilitySlot` | `startsAt, endsAt` (UTC) |
| `Appointment` | وضعیت‌ها: `PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED`؛ **Exclusion Constraint** روی `(ownerId, tstzrange)` برای وضعیت‌های فعال |
| `Review` | یکتا `(userId, targetType, targetId)`؛ `verifiedVisit` فقط با Appointment تکمیل‌شده |
| `Report` | گزارش تخلف آگهی/نظر/کاربر |
| `Notification` | `readAt`، نوع، payload |
| `AuditLog` | `prevHash`/`hash` زنجیره‌ای، actor، action، entity، متادیتا؛ بدون UPDATE/DELETE برای نقش اپلیکیشن |

## ایندکس‌ها
`Property(status, transactionType, cityId, neighborhoodId, price)`، GiST روی `geography`، `Appointment(ownerId, startsAt)`، `OtpRecord(phone, createdAt)`، `AuditLog(createdAt)`، `PriceSnapshot(neighborhoodId, capturedAt)`.

## Migration
Prisma Migrate؛ هر فاز Migration خودش را دارد و در کامیت همان فاز ثبت می‌شود. Seed فقط با برچسب `isDemo = true`.

## نگهداری داده
OTP: ۲۴ ساعت · Session منقضی: ۳۰ روز · AuditLog: حداقل ۱ سال · درخواست حذف حساب: ناشناس‌سازی داده شخصی.
