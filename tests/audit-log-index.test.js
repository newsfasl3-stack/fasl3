import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("audit history supports entity-only lookups without scanning the full log", () => {
  const migration = fs.readFileSync(new URL("../migrations/0284_audit_entity_created_index.sql", import.meta.url), "utf8");
  assert.match(migration, /CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_created/);
  assert.match(migration, /ON audit_logs\(entity_id, created_at DESC\)/);
});
