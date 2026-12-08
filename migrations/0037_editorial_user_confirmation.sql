ALTER TABLE editorial_review_queue ADD COLUMN user_confirmed_by TEXT;
ALTER TABLE editorial_review_queue ADD COLUMN user_confirmed_at TEXT;

CREATE INDEX IF NOT EXISTS idx_editorial_review_user_confirmation
ON editorial_review_queue(user_confirmed_by, user_confirmed_at, status);
