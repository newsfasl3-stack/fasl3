# اتصال تولید ویدئوی فصل سوم به Manus

## وضعیت
این شاخه یک اتصال اولیه و محافظت‌شده به Manus API v2 فراهم می‌کند. پنل: `/panel/video`.
کارها به‌صورت private در Manus ساخته می‌شوند و هیچ مسیر انتشار سایت/تلگرام وجود ندارد.

## تنظیمات لازم در Cloudflare
- Secret: `MANUS_API_KEY` (از Manus Developers)
- اجرای migration: `migrations/0205_manus_video_jobs.sql` از طریق مسیر کنترل‌شده انتشار D1
- دسترسی پنل: یکی از نقش‌های مدیر ارشد سایت، مدیریت رسانه، سردبیر، دبیر دپارتمان چندرسانه‌ای یا تولیدکننده چندرسانه‌ای یا مجوز `video_production`

## API
- `POST /api/video/jobs`: ایجاد Task در Manus با `agent_profile=lite` و `share_visibility=private`
- `GET /api/video/jobs`: صف کارهای کاربر جاری
- `GET /api/video/jobs/:uuid`: وضعیت Manus از `task.detail`

## محدودیت فعلی
Manus API v2 به‌طور مستند task ایجاد و وضعیت task را می‌دهد؛ این نسخه هنوز فایل MP4 را از رویدادهای پیام استخراج و به R2 منتقل نمی‌کند. تا زمان تکمیل دریافت فایل و storage، لینک task در Manus مسیر مشاهده و دریافت خروجی است. هیچ هزینه‌ای خارج از حساب Manus ایجاد نمی‌شود؛ پروفایل lite انتخاب شده اما رایگان بودن هر task تضمین نمی‌شود و پیش از تولید باید سهمیه/اعتبار حساب Manus کنترل شود.

منبع API: https://open.manus.ai/docs/v2/task.create و https://open.manus.ai/docs/v2/task.detail
