import test from "node:test";
import assert from "node:assert/strict";
import { normalizeVideoImportUrl, processVideoImportStep, videoImportProgress } from "../src/video-import.js";

test("پیوند اشتراک Drive به دانلود مستقیم برگردانده و پیوند ناامن رد می‌شود", () => {
  assert.equal(
    normalizeVideoImportUrl("https://drive.google.com/file/d/ABC123_-x/view?usp=sharing"),
    "https://drive.google.com/uc?export=download&confirm=t&id=ABC123_-x"
  );
  assert.equal(normalizeVideoImportUrl("http://example.com/v.mp4"), null);
  assert.equal(normalizeVideoImportUrl("https://127.0.0.1/v.mp4"), null);
  assert.equal(normalizeVideoImportUrl("https://localhost/v.mp4"), null);
  assert.equal(normalizeVideoImportUrl("https://faslesevom.ir/media-video/x.mp4"), null);
  assert.ok(normalizeVideoImportUrl("https://www.icloud.com/iclouddrive/0abc#video"));
});

function fakeDb() {
  const chunks = new Map();
  const state = { article: { id: "a1", video_url: null }, video: null, importRow: null, audit: 0 };
  const run = (sql, args) => {
    if (sql.startsWith("INSERT OR REPLACE INTO article_video_chunks")) chunks.set(args[0] + ":" + args[1], args[2]);
    else if (sql.startsWith("UPDATE article_video_imports SET status='fetching'")) {
      Object.assign(state.importRow, { status: "fetching", final_url: args[0], mime_type: args[1], byte_size: args[2], fetched_bytes: args[3] });
    } else if (sql.startsWith("INSERT OR REPLACE INTO article_videos")) state.video = args;
    else if (sql.startsWith("UPDATE articles SET video_url")) state.article.video_url = args[0];
    else if (sql.startsWith("UPDATE article_video_imports SET status='done'")) state.importRow.status = "done";
    else if (sql.startsWith("INSERT INTO audit_logs")) state.audit++;
    else if (sql.startsWith("DELETE FROM article_video_chunks")) {
      for (const key of [...chunks.keys()]) if (key.startsWith(args[0] + ":")) chunks.delete(key);
    } else if (sql.startsWith("DELETE FROM article_videos")) state.video = null;
    return { success: true };
  };
  const first = (sql, args) => {
    if (sql.includes("SUM(LENGTH(video_data))")) {
      let total = 0;
      for (const [key, value] of chunks) if (key.startsWith(args[0] + ":")) total += value.byteLength;
      return { total };
    }
    if (sql.includes("chunk_index=0")) return { video_data: chunks.get(args[0] + ":0") };
    if (sql.includes("FROM articles")) return state.article;
    return null;
  };
  return {
    state, chunks,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            run: async () => run(sql, args),
            first: async () => first(sql, args),
            all: async () => ({ results: [] }),
            _sql: sql, _args: args
          };
        }
      };
    },
    async batch(statements) { for (const st of statements) run(st._sql, st._args); }
  };
}

test("ویدیوی بزرگ از پیوند در چند گام پس‌زمینه گرفته و به مطلب وصل می‌شود", async () => {
  const size = 70 * 1024 * 1024 + 123;
  const file = new Uint8Array(size);
  file.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], 0); // ftyp isom
  const fetchImpl = async (url, options) => {
    const match = /bytes=(\d+)-(\d+)/.exec(options.headers.range);
    const start = Number(match[1]), end = Math.min(Number(match[2]), size - 1);
    return new Response(file.slice(start, end + 1), {
      status: 206,
      headers: { "content-range": "bytes " + start + "-" + end + "/" + size }
    });
  };
  const db = fakeDb();
  const row = {
    import_id: "imp1", article_id: "a1", source_url: "https://example.com/v.mp4",
    final_url: null, storage_key: "articles/a1/test.mp4", mime_type: null,
    byte_size: null, fetched_bytes: 0, status: "queued", caption: null, created_by: "u1"
  };
  db.state.importRow = row;
  const env = { DB: db };
  let result = await processVideoImportStep(env, row, fetchImpl);
  assert.equal(result.status, "fetching");
  assert.equal(videoImportProgress(db.state.importRow).percent, 45);
  result = await processVideoImportStep(env, db.state.importRow, fetchImpl);
  assert.equal(result.status, "fetching");
  result = await processVideoImportStep(env, db.state.importRow, fetchImpl);
  assert.equal(result.status, "done");
  assert.equal(db.state.article.video_url, "https://faslesevom.ir/media-video/articles/a1/test.mp4");
  assert.equal(db.state.importRow.status, "done");
  assert.equal(db.state.audit, 1);
});
