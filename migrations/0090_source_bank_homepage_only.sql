-- بانک منابع: فقط نام و نشانی صفحه اصلی منبع، یک ردیف برای هر دامنه.
-- پیوند منبع هر خبر در جدول sources و زیر همان خبر می‌ماند و اینجا
-- تکرار نمی‌شود. بانک با همگام‌سازی روزانه از منابع خبرها و رادار
-- تکمیل می‌شود (src/source-bank.js).
CREATE TABLE IF NOT EXISTS source_bank (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  homepage_url TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'media'
    CHECK (source_type IN ('official','media','social','document','other')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_source_bank_name ON source_bank(name);
