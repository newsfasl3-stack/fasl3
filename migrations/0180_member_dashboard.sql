-- پیشخوان اعضای فصل سوم: مشخصات کامل هر عضو با سمت و عکس
-- داده واقعی اشخاص ساخته نمی‌شود؛ ردیف هر عضو موجود با فیلدهای خالی ساخته می‌شود
-- تا خود عضو آن‌ها را کامل کند. شماره ملی فقط ماسک‌شده و رمزنگاری‌شده نگه داشته می‌شود.
CREATE TABLE IF NOT EXISTS member_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  father_name TEXT,
  national_code_masked TEXT,
  national_code_hash TEXT,
  national_code_ciphertext TEXT,
  national_code_iv TEXT,
  birth_date TEXT,
  mobile TEXT,
  phone TEXT,
  address TEXT,
  position_title TEXT,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  photo_mime TEXT,
  photo_base64 TEXT,
  membership_number TEXT,
  card_status TEXT NOT NULL DEFAULT 'not_issued'
    CHECK (card_status IN ('not_issued','incomplete','ready','issued','revoked')),
  card_prepared_at TEXT,
  card_prepared_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  card_issued_at TEXT,
  pending_changes_json TEXT,
  pending_submitted_at TEXT,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO member_profiles(user_id,updated_at)
SELECT id,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM users;

CREATE UNIQUE INDEX IF NOT EXISTS idx_member_membership_number
  ON member_profiles(membership_number) WHERE membership_number IS NOT NULL;
