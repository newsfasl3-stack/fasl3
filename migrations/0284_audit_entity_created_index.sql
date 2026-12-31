-- Speed up editor/workflow lookups that filter audit history by entity_id
-- without also supplying entity_type. This is additive and preserves all audit rows.
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_created
ON audit_logs(entity_id, created_at DESC);
