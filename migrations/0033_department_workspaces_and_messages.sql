-- فضای کاری دبیران دپارتمان‌ها و پیام‌رسان داخلی
INSERT OR IGNORE INTO roles(id,code,title)
VALUES ('role-dept-international-editor','dept_international_editor','دبیر دپارتمان بین‌الملل');

CREATE TABLE IF NOT EXISTS editorial_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  read_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_editorial_messages_thread
  ON editorial_messages(sender_id,recipient_id,created_at);
CREATE INDEX IF NOT EXISTS idx_editorial_messages_inbox
  ON editorial_messages(recipient_id,read_at,created_at);
