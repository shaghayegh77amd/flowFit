# FitFlow v2 — UI Complete (Pilot Source)

**FitFlow** یک وب‌اپ فارسی RTL برای مربی و شاگرد است. این بسته یک **بازطراحی واقعی رابط کاربری در سورس Next.js v1.4** به‌همراه دمو مستقل قابل کلیک است؛ محصول هنوز به‌صورت آنلاین مستقر یا با حساب Supabase واقعی در این محیط تست End-to-End نشده است.

## مسیر سریع: پیش‌نمایش بدون نصب

فایل `FITFLOW_V2_DEMO_ONE_CLICK.html` را با مرورگر باز کنید؛ CSS و JavaScript داخل همان فایل قرار گرفته‌اند. از صفحه ورودِ **دمو** نقش مربی یا شاگرد را انتخاب کنید. داده‌های دمو نمونه‌اند و در مرورگر محلی ذخیره می‌شوند؛ این ورود و ذخیره، امن یا واقعی نیست.

برای شروع با سرور ساده (بدون npm install):

```bash
node scripts/serve-demo.mjs
```

بعد `http://localhost:4173/demo/` را باز کنید.

## چه چیزهایی در v2 تغییر کرد؟

- هویت بصری تصویب‌شده: **Deep Violet `#39266C`، Amethyst `#694AD6`، Lavender `#EAE3FF`، Peach `#FFC6A8`، Warm Paper `#F7F5F1`**.
- داشبورد مربی و شاگرد بازطراحی شدند؛ هیرو، کارت‌های محتوایی متمایز، آمار واقعی استخراج‌شده از داده‌های نقش، ترکیب‌بندی RTL و ریسپانسیو.
- لایه مستقل `app/visual-system.css` برای Design Tokens و کامپوننت‌ها، به‌علاوه `demo/visual-demo.css` برای نمایش نمونه.
- اجزای قابل استفاده مجدد: `components/ui/FitIcon.tsx`، `FoodArt.tsx` و `FeatureCard.tsx`.
- ناوبری نقش‌ها با آیکون‌های SVG یکدست شد و فضای موبایل با نوار پایین حفظ شد.
- صفحات مستقل کلی غذا و تمرین شاگرد با همین زبان بصری هماهنگ شدند.
- دمو ویرایش شد تا ورود دمو، داشبورد شاگرد، داشبورد مربی و فلوهای برنامه‌ساز این طراحی را نشان دهند.
- حالت‌های hover/focus/empty، فاصله‌ها، کنتراست و `prefers-reduced-motion` اصلاح شدند.
- **قابلیت‌های قبلی حذف نشده‌اند**: ساخت برنامه روزبه‌روز مربی، انتخاب از کتابخانه، ساخت موارد اختصاصی، کپی ماه قبل، انتشار، برنامه کلی و تقویم اختیاری غذا و تمرین، ذخیره و ویرایش تقویم هفته، چک‌این و بازخورد ویدیویی.

## نصب نسخه Next.js (نیازمند سرویس Supabase)

پیش‌نیاز: Node.js 22 یا بالاتر و npm.

```bash
npm install
cp .env.example .env.local
```

در `.env.local` مقادیر پروژه Supabase خود را قرار دهید:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

در Supabase SQL Editor فایل‌های زیر را **به ترتیب** اجرا کنید:

1. `supabase/migrations/20251116090001_foundation.sql`
2. `supabase/migrations/20251116090002_workouts_and_guards.sql`
3. `supabase/migrations/20251116090003_pilot_features.sql`
4. `supabase/migrations/20251116090004_workout_week_planner.sql`
5. `supabase/migrations/20251116090005_weekly_meal_plan_save.sql`

در تنظیمات Auth، URL پیش‌فرض `http://localhost:3000` و callback `http://localhost:3000/auth/callback` را مطابق محیط خود تنظیم کنید. سپس:

```bash
npm run dev
```

روی `http://localhost:3000` باز کنید. **کلید secret/service-role را در متغیرهای `NEXT_PUBLIC_` قرار ندهید**. برای جزئیات بیشتر فلوها، تأیید ایمیل و Storage خصوصی ویدیو، `README_v1_REFERENCE.md` را بخوانید.

## تست و وضعیت تأیید

```bash
npm test                   # تست فلوهای دمو، ساختار سورس، موبایل و Visual System
npm run check:syntax       # پارس فایل‌های TS/TSX؛ نیازمند npm install
npm run typecheck          # تایپ‌چک کامل، نیازمند نصب وابستگی‌ها
npm run build              # بیلد Next.js، نیازمند نصب وابستگی‌ها
npm run demo:bundle        # خروجی فایل HTML مستقل
```

تست‌های `npm test`، **تست سینتکس ۱۵۷ فایل TS/TSX** و رندر بصری دمو در اندازه موبایل و دسکتاپ در محیط تولید این بسته پاس شدند. کنترل خطاهای JavaScript و overflow افقی برای دو نقش نیز بدون خطا بود.

**محدودیت تأیید:** نصب npm در محیط تولید این بسته به‌دلیل محدودیت دسترسی به رجیستری تکمیل نشد؛ بنابراین **Typecheck کامل، Build Next.js و تست جریان‌های واقعی با Supabase تأیید نشده‌اند**. دمو اعتبارسنجی طراحی و تعامل است، نه اثبات آماده‌بودن نسخه Production. قبل از استفاده از اطلاعات پزشکی/ویدیوهای واقعی، امنیت، RLS، آپلود خصوصی، فرایند حذف داده، رضایت کاربر و پایداری ذخیره‌سازی را در محیط واقعی ارزیابی کنید.

## معماری مختصر

- سورس Next.js: `app/`، `components/`، `lib/`
- طراحی v2: `app/visual-system.css`، `design-tokens.json`، `components/ui/`
- دمو: `demo/` و `FITFLOW_V2_DEMO_ONE_CLICK.html`
- داده و مهاجرت‌ها: `data/` و `supabase/migrations/`
- تست‌ها: `tests/`

داده‌های دمو ساختگی و نمونه‌های کتابخانه صرفاً نقطه شروع برای آزمایش محصول هستند؛ توصیه فردی پزشکی یا رژیم غذایی محسوب نمی‌شوند.
