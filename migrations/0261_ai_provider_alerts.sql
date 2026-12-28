-- هشدار سقف هزینه/سهمیه مسیرهای هوش مصنوعی (دستور شهرام، ۷ دی ۱۴۰۵):
-- وقتی مسیر مدل به سقف می‌خورد، پنل باید هشدار نشان دهد و ایمیل بفرستد؛
-- این جدول وضعیت حادثه جاری هر مسیر را نگه می‌دارد تا ۱۷۳ خطای سقف
-- به ۱۷۳ ایمیل تبدیل نشود (یک ایمیل برای هر حادثه در هر شبانه‌روز).
CREATE TABLE IF NOT EXISTS ai_provider_alerts (
  provider TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'cap',
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  error_count INTEGER NOT NULL DEFAULT 1,
  last_task TEXT,
  last_error TEXT,
  fallback_state TEXT,
  email_sent_at TEXT,
  email_status TEXT
);
