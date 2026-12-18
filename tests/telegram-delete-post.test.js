import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { deleteArticleFromTelegram, processTelegramDeletionRequests } from "../src/telegram-publication.js";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0080_telegram_post_deletion.sql", import.meta.url), "utf8");

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE articles (id TEXT PRIMARY KEY, slug TEXT, status TEXT);
    CREATE TABLE article_telegram_deliveries (
      id TEXT PRIMARY KEY, article_id TEXT, channel_id TEXT, chat_id TEXT,
      status TEXT, telegram_message_id INTEGER, error TEXT, sent_at TEXT,
      created_at TEXT, updated_at TEXT, deleted_at TEXT, delete_requested_at TEXT
    );
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details_json TEXT);
    INSERT INTO articles VALUES ('a1','draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28','published');
    INSERT INTO article_telegram_deliveries (id,article_id,channel_id,chat_id,status,telegram_message_id)
      VALUES ('d1','a1','c1','-100123','sent',1458);
  `);
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    }
  };
  return { db, env: { DB, TELEGRAM_BOT_TOKEN: "test-token" } };
}

test("deleteArticleFromTelegram calls deleteMessage and marks delivery deleted", async () => {
  const { db, env } = makeEnv();
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(options.body) });
    return { ok: true, status: 200, json: async () => ({ ok: true, result: true }) };
  };
  try {
    const result = await deleteArticleFromTelegram(env, "a1", { id: "admin-1" });
    assert.equal(result.ok, true);
    assert.equal(result.deleted, 1);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url.endsWith("/deleteMessage"));
    assert.deepEqual(calls[0].body, { chat_id: "-100123", message_id: 1458 });
    const row = db.prepare("SELECT status, deleted_at FROM article_telegram_deliveries WHERE id='d1'").get();
    assert.equal(row.status, "sent"); // رکورد می‌ماند تا ارسال خودکار تکرار نشود
    assert.ok(row.deleted_at);
    const audit = db.prepare("SELECT action FROM audit_logs").get();
    assert.equal(audit.action, "telegram_post_deleted");
  } finally { globalThis.fetch = originalFetch; }
});

test("scheduled deletion requests are processed without panel click", async () => {
  const { db, env } = makeEnv();
  db.prepare("UPDATE article_telegram_deliveries SET delete_requested_at='2026-12-14T00:00:00Z'").run();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, result: true }) });
  try {
    const result = await processTelegramDeletionRequests(env);
    assert.equal(result.deleted, 1);
    const row = db.prepare("SELECT deleted_at, delete_requested_at FROM article_telegram_deliveries WHERE id='d1'").get();
    assert.ok(row.deleted_at);
    assert.equal(row.delete_requested_at, null);
  } finally { globalThis.fetch = originalFetch; }
});

test("panel button, route guard, scheduled processing and migration are wired", () => {
  assert.ok(panel.includes("حذف از تلگرام"));
  assert.ok(panel.includes("/telegram-delete"));
  assert.ok(index.includes("telegramDeleteMatch"));
  assert.ok(index.includes('hasRole(actor, ["admin","chief_editor"])'));
  assert.ok(main.includes("processTelegramDeletionRequests(env)"));
  assert.ok(migration.includes("draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28"));
  assert.ok(migration.includes("delete_requested_at"));
});

test("independent deletion request survives article deletion", async () => {
  const { db, env } = makeEnv();
  db.exec(`CREATE TABLE telegram_deletion_requests (id TEXT PRIMARY KEY, article_id TEXT, chat_id TEXT, telegram_message_id INTEGER, deleted_at TEXT, error TEXT, created_at TEXT, updated_at TEXT);
    INSERT INTO telegram_deletion_requests (id,article_id,chat_id,telegram_message_id) VALUES ('r1','gone','-100999',77);`);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, result: true }) });
  try {
    const result = await processTelegramDeletionRequests(env);
    assert.equal(result.deleted, 1);
    assert.ok(db.prepare("SELECT deleted_at FROM telegram_deletion_requests WHERE id='r1'").get().deleted_at);
  } finally { globalThis.fetch = originalFetch; }
});
