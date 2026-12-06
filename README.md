This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
"# golden-galze-admin"

## إيصالات التحويل

تُعرض إيصالات InstaPay عبر Server Action بعد التحقق من جلسة الأدمن، وباستخدام جلسة Supabase الحالية وسياسات Storage الخاصة. لا يحتاج التطبيق إلى `SUPABASE_SERVICE_ROLE_KEY`.

تُدار أرقام التواصل، وطرق الدفع وبيانات InstaPay، ورسوم ومناطق التوصيل، وإتاحة استقبال الطلبات من صفحة إعدادات المتجر. تُحفظ رسوم المناطق في إعدادات `store_settings` الحالية دون إنشاء جدول جديد.

جملتا الصفحة الرئيسية (`welcome_message` و`welcome_paragraph`) تُحفظان في عمودين جديدين بجدول `store_settings`، ويقرأهما المتجر عبر دالة `get_storefront_content`. شغّل ملف `supabase/migrations/20261206000000_add_welcome_content.sql` مرة واحدة في Supabase قبل استخدام الحقول الجديدة؛ الداشبورد والمتجر يستخدمان النص الافتراضي لحين تشغيله.

رابط الدفع الاختياري الخاص بـ InstaPay يُحفظ مع رقم الحساب في نفس عمود `instapay_account` مفصولًا بسطر جديد، حتى لا يحتاج المتجر إلى تغيير في قاعدة البيانات. عند وجوده يفتح الضغط على رقم الحساب في صفحة الدفع تطبيق InstaPay على الحساب مباشرة.
