# راهنمای API تحریریه فصل سوم

## پیش‌نیازهای Worker

در تنظیمات Worker با نام fasl3، بخش Production → Variables and Secrets، این دو مقدار محرمانه را تعریف کنید:

- AUTH_SECRET: مقدار تصادفی محرمانه با حداقل ۳۲ نویسه.
- BOOTSTRAP_TOKEN: مقدار تصادفی محرمانه با حداقل ۲۴ نویسه؛ فقط برای ایجاد مدیر اولیه.

Binding دیتابیس باید با نام DB به دیتابیس fasl3-db متصل باشد. این مقادیر را در GitHub یا کد منبع قرار ندهید.

## ایجاد مدیر اولیه

پس از انتشار نسخه API، فقط یک بار درخواست زیر را ارسال کنید. مقادیر نمونه را با اطلاعات واقعی جایگزین کنید:

~~~bash
curl -X POST "https://fasl3.news-fasl3.workers.dev/api/auth/bootstrap" \
  -H "Content-Type: application/json" \
  -H "X-Bootstrap-Token: YOUR_BOOTSTRAP_TOKEN" \
  -d '{"display_name":"مدیر سامانه","email":"admin@example.com","password":"A_LONG_UNIQUE_PASSWORD"}'
~~~

این مسیر پس از ایجاد اولین مدیر، درخواست‌های بعدی را رد می‌کند. پاسخ موفق شامل توکن دسترسی است؛ آن را محرمانه نگه دارید.

## ورود و احراز هویت

POST /api/auth/login

بدنه: {"email":"...","password":"..."}

توکن دریافتی را در درخواست‌های محافظت‌شده با هدر Authorization: Bearer ACCESS_TOKEN بفرستید.

توکن ۸ ساعت اعتبار دارد. گذرواژه‌ها با PBKDF2 و salt تصادفی ذخیره می‌شوند؛ گذرواژه خام ذخیره نمی‌شود.

## مسیرها

| روش | مسیر | دسترسی |
|---|---|---|
| GET | /health | عمومی؛ سلامت Worker |
| GET | /api | عمومی؛ معرفی API |
| GET | /api/health/db | عمومی؛ شمارنده‌های غیرحساس دیتابیس |
| POST | /api/auth/bootstrap | توکن راه‌اندازی؛ فقط یک بار |
| POST | /api/auth/login | عمومی |
| GET | /api/auth/me | کاربر واردشده |
| GET | /api/roles | مدیر سامانه یا مدیر رسانه |
| GET/POST | /api/users | فهرست: مدیر سامانه/رسانه؛ ایجاد: فقط مدیر سامانه |
| PATCH | /api/users/:id/roles | فقط مدیر سامانه |
| PATCH | /api/users/:id/status | فقط مدیر سامانه |
| GET | /api/desks | کاربر واردشده |
| POST | /api/desks | مدیر سامانه، مدیر رسانه یا سردبیر |
| PATCH | /api/desks/:id | مدیر سامانه، مدیر رسانه یا سردبیر |
| GET/POST | /api/story-ideas | کاربر واردشده |
| PATCH | /api/story-ideas/:id | مدیر سامانه، مدیر رسانه، سردبیر یا دبیر میز |

### ایجاد کاربر

POST /api/users

~~~json
{
  "display_name": "نام همکار",
  "email": "colleague@example.com",
  "password": "A_LONG_UNIQUE_PASSWORD",
  "roles": ["reporter"]
}
~~~

نقش‌های ثابت: admin، media_manager، chief_editor، desk_editor، reporter، researcher، fact_checker و seo_editor.

### ایجاد سوژه

POST /api/story-ideas

~~~json
{
  "title": "عنوان سوژه",
  "summary": "خلاصه و توضیح سوژه",
  "desk_id": "desk-rights",
  "priority": 3,
  "source_url": "https://example.com/source"
}
~~~

وضعیت‌های مجاز سوژه: new، reviewing، approved، assigned، rejected، published و archived.

## ملاحظات نسخه نخست

- این نسخه API پایه کاربران، نقش‌ها، میزها و سوژه‌ها را فراهم می‌کند؛ هنوز پنل گرافیکی تحریریه، دعوت ایمیلی، بازیابی گذرواژه، محدودسازی نرخ ورود و گردش کامل مأموریت خبرنگار پیاده‌سازی نشده‌اند.
- توکن دسترسی در کلاینت باید در فضای امن نگهداری شود و در URL یا لاگ ثبت نشود.
- قبل از استفاده عمومی، محدودسازی نرخ درخواست‌های ورود و سیاست دقیق CORS باید متناسب با دامنه نهایی تنظیم شود.
- مسیر عمومی دیتابیس فقط تعداد رکوردها را نشان می‌دهد و اطلاعات کاربران را افشا نمی‌کند.
