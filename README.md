# 🍩 جولدن جليز دونات — لوحة الإدارة

لوحة تحكم عربية (RTL) لإدارة متجر **جولدن جليز دونات**: المنتجات والمخزون، الطلبات، العملاء، وإعدادات المتجر.

- **الإدارة:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
- **البيانات:** Supabase (Postgres + RPCs + Storage)
- **الحالة:** Redux Toolkit
- **الفورمات:** React Hook Form + Zod
- **المتجر المرتبط:** [golden-galze](https://github.com/ahmed-dev-reda/golden-galze) — نفس مشروع Supabase

---

## 1) نظرة سريعة

1. الأدمن بيسجّل دخول بحساب Supabase واحد مسموح له (`ADMIN_USER_ID`).
2. من اللوحة بيضيف/يعدّل المنتجات، يرفع الصور، ويحدد **مخزون اليوم**.
3. الطلبات بتوصل من المتجر وتتجمّع حسب **تاريخ التسليم**.
4. الأدمن بيغيّر حالة الطلب، يأجّله، أو يعلّمه كمُسلَّم.
5. من **إعدادات المتجر** بيتحكم في النصوص، التواصل، السوشيال، الدفع، التوصيل، أيام العمل، وإتاحة استقبال الطلبات.
6. كل التغييرات بتظهر في المتجر فورًا لأن الاتنين على نفس قاعدة البيانات.

---

## 2) التشغيل

```bash
npm install
npm run dev
```

افتح [http://localhost:3000](http://localhost:3000).

> المتجر بيستخدم نفس البورت افتراضيًا. لو هتشغّل الاتنين مع بعض:
> `npm run dev -- -p 3001`

### الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | سيرفر التطوير |
| `npm run build` | بناء الإنتاج |
| `npm run start` | تشغيل نسخة الإنتاج |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | فحص الأنواع |

---

## 3) متغيرات البيئة

أنشئ `.env` (أو `.env.local`) بجوار `package.json`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
ADMIN_USER_ID=00000000-0000-0000-0000-000000000000
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_CHAT_ID=your-telegram-chat-id
```

| المتغير | مطلوب | الاستخدام |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | رابط مشروع Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | المفتاح العام (يقبل `NEXT_PUBLIC_SUPABASE_ANON_KEY` كبديل) |
| `ADMIN_USER_ID` | ✅ | UUID حساب الأدمن الوحيد المسموح له بالدخول |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ | غير مستخدم؛ التطبيق بيعمل كل حاجة بجلسة الأدمن وRLS |
| `TELEGRAM_BOT_TOKEN` | ❌ | توكن بوت تليجرام لإرسال إشعار عند تعديل الطلب |
| `TELEGRAM_CHAT_ID` | ❌ | شات الأدمن اللي بيستقبل الإشعارات |

> لو متغيرات تليجرام مش موجودة، التطبيق بيكمل عادي من غير إرسال إشعار.
> لا تضع توكن البوت في أي متغير يبدأ بـ `NEXT_PUBLIC_`.

> ⚠️ ملف `.env` غير متتبَّع في Git. لا تضع أي مفاتيح سرية في كود الواجهة.

---

## 4) الصلاحيات والدخول

- تسجيل الدخول عبر **Supabase Auth** (Email + Password).
- بعد نجاح الدخول بيتأكد إن `user.id === ADMIN_USER_ID`، وإلا بيسجّل خروجه ويحوّله لـ `/login?error=unauthorized`.
- `src/proxy.ts` بيحدّث جلسة Supabase على كل Request.
- كل صفحة وكل Server Action بتبدأ بـ `requireAdmin()` من `src/lib/auth/admin.ts`.
- تغيير كلمة المرور أو البريد الإلكتروني بيتطلب إدخال كلمة المرور الحالية والتحقق منها أولًا.
- تغيير البريد بيمشي على نظام تأكيد البريد في Supabase؛ لو التأكيد مفعّل، التغيير ما بيتمّش غير بعد فتح رابط التأكيد.

---

## 5) الصفحات والوظائف

| المسار | الوظيفة |
|---|---|
| `/login` | تسجيل دخول الأدمن |
| `/dashboard` | مؤشرات اليوم + مخزون اليوم + حجوزات بكرة |
| `/dashboard/products` | إدارة المنتجات والمخزون |
| `/dashboard/orders` | الطلبات مجمّعة حسب تاريخ التسليم |
| `/dashboard/orders/[id]` | تفاصيل الطلب |
| `/dashboard/clients` | العملاء والحظر |
| `/dashboard/clients/blocked` | العملاء المحظورين |
| `/dashboard/settings` | إعدادات المتجر + البريد الإلكتروني + كلمة المرور |

### لوحة التحكم

- قيمة طلبات اليوم، عدد طلبات اليوم، حجوزات بكرة، الطلبات النشطة.
- الطلبات المكتملة، إجمالي الإيرادات، المنتجات الناقصة/غير المحددة المخزون.
- **الطلبات الملغاة تظهر لكن فلوسها لا تُحسب ضمن الإيرادات.**
- جدول مخزون اليوم: المحدد = المتبقي + المباع.

### المنتجات

- إضافة/تعديل/حذف أي منتج (مش مقتصر على الدونات).
- رفع صورة (JPG/PNG/WebP، بحد أقصى 5MB) إلى bucket `donuts`.
- **السعر الفعلي** في `donuts.price` و**سعر الخصم** الاختياري في `donuts.discount_price`.
- **الصنف** نص حر: بتختار من الأصناف الموجودة أو تضيف صنف جديد من نفس الفورم.
- **حذف الصنف** من فورم المنتج: بيشيل الصنف من كل المنتجات اللي بتستخدمه بعد تأكيد، والمنتجات بتفضل موجودة بدون صنف. الأصناف في القائمة بتيجي من المنتجات نفسها، فالصنف المحذوف بيختفي من الاختيارات.
- الإتاحة (`is_available`).
- **مخزون اليوم** فردي أو جماعي، ويُحفظ في `donuts.today_stock` (numeric، و`NULL` يعني غير محدد).

### الطلبات

- تجميع حسب `dilivery_date`: اليوم، بكرة، بعد بكرة، اتسلمت، ملغاة، قديمة/غير مصنفة.
- بحث بالاسم/الموبايل/الملاحظات، وفلترة بالحالة وطريقة الدفع، وترقيم صفحات مستقل لكل مجموعة.
- تغيير الحالة: `PENDING` / `READY` / `DELIVERED` / `CANCELLED`.
- تأجيل التسليم لبكرة أو بعد بكرة فقط (بتوقيت القاهرة).
- تفاصيل الطلب: العنوان، الأصناف، الدفع، إثبات التحويل، لينك الموقع، واتساب، ونسخ الموقع.
- **تعديل منتجات الطلب وكمياته** من صفحة التفاصيل: إضافة/حذف منتج، تغيير الكمية، وإعادة حساب `subtotal` و`total` تلقائيًا. طلبات اليوم النشطة بتعدّل `today_stock` بالفرق، وطلبات المتوصلة/الملغاة مقفولة ضد التعديل.
- **إشعار تليجرام بعد تعديل الطلب**: بيوصل شات الأدمن برسالة «تم تعديل الطلب» فيها نفس بيانات إشعار المتجر (العميل، العنوان، الأصناف، الإجماليات، الدفع، وميعاد التوصيل).

### العملاء

- عرض العملاء وحظر/فك حظر.
- حظر عميل برقم الموبايل مباشرة.
- صفحة مستقلة للمحظورين.

### إعدادات المتجر

الكروت مقسّمة ملف لكل كارت في `src/components/forms/store-settings/`:

| الكارت | المحتوى |
|---|---|
| نصوص الصفحة الرئيسية | `welcome_message` و`welcome_paragraph` وملاحظة المتجر |
| بيانات التواصل | أرقام المتجر والواتساب والرقم البديل |
| منصات التواصل | Facebook / TikTok / Instagram / YouTube |
| طرق الدفع | الدفع عند الاستلام + InstaPay وحسابه ورابط الدفع |
| إعدادات التوصيل | محافظات، ومناطق وأسعار لكل محافظة، إلغاء الرسوم، حد التوصيل المجاني |
| أيام العمل والإجازات | الأيام المتاحة للحجز وتواريخ الإجازات |
| إتاحة الطلبات | فتح/غلق استقبال الطلبات ورسالة الإغلاق |

تفاصيل مهمة:

- **إلغاء رسوم التوصيل:** المتجر بيقرأ `delivery_fee = 0`، والقيم الأصلية بتتحفظ في `delivery_fee_before_waiver` و`delivery_fees_before_waiver`.
- **المحافظات والمناطق:** بتتحفظ في نفس عمودَي `delivery_areas` و`delivery_fees` بصيغة `المحافظة — المنطقة`، فمش محتاجة migration أو تعديل على RPC. المناطق القديمة اللي من غير محافظة بتتحط تحت «الإسكندرية».
- **التوصيل المجاني:** عند وصول `subtotal` للحد المحدد، التوصيل بيبقى مجاني.
- **رابط InstaPay:** بيتحفظ مع رقم الحساب في نفس عمود `instapay_account` مفصولًا بسطر جديد.
- لو أعمدة اختيارية لسه مش موجودة في قاعدة البيانات، الحفظ بيرجّع رسالة عربية واضحة بدل خطأ عام.

---

## 6) المعمارية

```text
src/
├─ app/
│  ├─ layout.tsx                 # RTL + الخطوط + Redux + Theme + Toasts
│  ├─ login/                     # صفحة وأكشن تسجيل الدخول
│  ├─ actions/auth.ts            # تسجيل الخروج
│  └─ dashboard/
│     ├─ page.tsx                # لوحة التحكم
│     ├─ products/               # صفحة + Server Actions
│     ├─ orders/                 # صفحة + [id] + Server Actions
│     ├─ clients/                # صفحة + blocked + Server Actions
│     └─ settings/               # صفحة + حفظ الإعدادات + البريد + كلمة المرور
├─ components/
│  ├─ forms/                     # RHF: المنتجات، الدخول، الإعدادات، البريد، الباسورد
│  ├─ tables/                    # جداول المنتجات/الطلبات/العملاء
│  ├─ dashboard/                 # حالة الطلب، التأجيل، واتساب، العنوان
│  ├─ layout/                    # الهيدر والسايدبار
│  ├─ providers/                 # Redux Provider
│  └─ ui/                        # مكوّنات shadcn/Radix
├─ lib/
│  ├─ auth/admin.ts              # requireAdmin
│  ├─ data/                      # قراءات Supabase للسيرفر
│  ├─ store/                     # Redux store + slices
│  ├─ supabase/                  # client/server/middleware/upload
│  ├─ validations/               # Zod schemas مشتركة
│  ├─ business-date.ts           # تاريخ القاهرة
│  ├─ order-format.ts            # الحالات والتجميع والعملات
│  └─ store-settings.ts          # أنواع وإعدادات افتراضية
└─ proxy.ts                      # تحديث جلسة Supabase
```

### Redux

- `products-slice`: قائمة المنتجات، المخزون، والمنتج قيد التعديل.
- `toast-slice`: رسائل النجاح/الخطأ.
- الحالة المؤقتة للـ UI (Dialog، Pending، نسخ، إظهار الباسورد) تفضل `useState`.

### Zod + React Hook Form

- نفس الـ schema مستخدمة في الفورم وServer Action.
- أمثلة: `lib/validations/auth.ts`، `product.ts`، `order.ts`، `stock.ts`، `customer.ts`، `store-settings.ts`.
- كل رسائل التحقق عربية.

### التواريخ

- كل حسابات اليوم/بكرة/بعد بكرة بتوقيت **`Africa/Cairo`** من السيرفر، وليس توقيت المتصفح.
- تاريخ التسليم محفوظ في `orders.dilivery_date` كنص `YYYY-MM-DD`.

---

## 7) قاعدة البيانات

### الجداول المستخدمة

| الجدول | الاستخدام |
|---|---|
| `donuts` | المنتجات، الصور، السعر الفعلي وسعر الخصم، الصنف، الإتاحة، `today_stock` |
| `orders` | الطلبات، الحالة، الدفع، تاريخ التسليم، الملاحظات |
| `order_items` | أصناف الطلب والكميات وأسعار الوحدات |
| `customers` | بيانات العميل، العنوان، الحظر |
| `store_settings` | صف واحد `id = true` لكل إعدادات المتجر |

### Storage

- Bucket: **`donuts`** (public) لصور المنتجات.
- الصورة لازم تكون JPG/PNG/WebP وبحد أقصى 5MB.

### RPCs المستخدمة من المتجر

- `get_storefront_settings`
- `get_storefront_content`
- `get_storefront_note`
- `get_storefront_delivery_threshold`
- `create_guest_order`

> `store_settings` غير مقروء للـ anon؛ المتجر بيقرأ من الـ RPCs.

---

## 8) النشر

- المشروع متوافق مع Vercel (Next.js).
- اضبط نفس متغيرات البيئة على بيئة النشر.
- المتجر المنشور: `https://golden-galze.vercel.app`
- تأكد إن نطاق Supabase مضاف في `next.config.ts` لصور الـ Storage.

---

## 9) متطلبات قاعدة البيانات (مهم)

بعض الميزات تعتمد على أعمدة/RPCs لازم تكون موجودة في Supabase. لو لسه متطبّقتش:

- `store_settings.store_note`
- `store_settings.welcome_message` و`welcome_paragraph` (ودالة `get_storefront_content`)
- `store_settings.delivery_fee_waived`
- `store_settings.delivery_fee_before_waiver`
- `store_settings.delivery_fees_before_waiver`
- `store_settings.free_delivery_threshold`
- دالة `get_storefront_note`
- دالة `get_storefront_delivery_threshold`
- `donuts.discount_price` — العمود الجديد لسعر الخصم
  (الكود في `supabase/migrations/20261211000000_add_donuts_discount_price.sql`)

لحد ما تتشغّل، التطبيق بيشتغل بسلوك احتياطي، والحفظ بيرجّع رسالة واضحة بخصوص الجزء الناقص.

---

## 10) ملاحظات أمان

- مفتاح `service_role` غير مطلوب وغير مستخدم.
- كل القراءات/الكتابات الحساسة بتحصل بجلسة الأدمن تحت سياسات RLS.
- صور إثبات InstaPay في المتجر بتتبعت تيليجرام ومش بتتحفظ في Storage.
- غيّر كلمة مرور الأدمن من صفحة الإعدادات بشكل دوري.
