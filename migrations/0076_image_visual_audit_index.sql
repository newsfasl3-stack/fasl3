-- نمایه خواندن نتیجه بررسی بصری جلد از سند حسابرسی در فهرست و پرونده خبر.
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_action_created
  ON audit_logs(entity_type, entity_id, action, created_at DESC);
