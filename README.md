# فصل سوم

هسته فنی سامانه جامع هوشمند رسانه‌ای فصل سوم.

## اجزای فعلی

- Cloudflare Worker با ورودی در src/index.js
- پایگاه داده Cloudflare D1 با Binding به نام DB
- مهاجرت هسته تحریریه در migrations/0001_editorial_core.sql
- API اولیه احراز هویت، کاربران، نقش‌ها، میزهای خبری و سوژه‌ها

## راهنما

راهنمای تنظیم Secrets، ایجاد مدیر اولیه و استفاده از مسیرهای API در [docs/api.md](docs/api.md) قرار دارد.

## توسعه

اعتبارسنجی نحوی فایل Worker از طریق GitHub Actions و دستور node --check انجام می‌شود.
