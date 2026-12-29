-- حافظه حذف تکرار ایمیل هشدار سقف، جدا از ردیف بنر (۸ دی ۱۴۰۵):
-- ردیف ai_provider_alerts با موفقیت مسیر پاک می‌شود تا آیکن برداشته شود،
-- اما همان پاک‌شدن، حافظه «ایمیل امروز فرستاده شد» را هم می‌برد و چون
-- مصرف بالای آستانه سقف بود، هر موفقیت یک ایمیل آستانه تازه می‌ساخت
-- (۷۷ ایمیل در هشت دقیقه و پرشدن سهمیه روزانه Resend). این جدول
-- تصاحب ایمیل هر مسیر و نوع هشدار در هر روز تهران را نگه می‌دارد و
-- با موفقیت مسیر پاک نمی‌شود؛ تصاحب پیش از ارسال و اتمیک است تا
-- فراخوان‌های هم‌زمان هم فقط یک ایمیل بسازند.
CREATE TABLE IF NOT EXISTS ai_alert_email_claims (
  provider TEXT NOT NULL,
  kind TEXT NOT NULL,
  claim_day TEXT NOT NULL,
  claimed_at TEXT NOT NULL,
  email_sent_at TEXT,
  email_status TEXT NOT NULL DEFAULT 'pending',
  PRIMARY KEY (provider, kind, claim_day)
);
