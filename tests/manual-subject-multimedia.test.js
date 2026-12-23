import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessDraftQuality } from "../src/drafts.js";
import { articleMaximumWords, articleMinimumWords, isMultimediaArticle } from "../src/editorial-policy.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

const clip = {
  title: "پشت‌صحنه شغل وکالت را در این کلیپ ببینید",
  lead: "این کلیپ، واقعیت‌های کمتر دیده‌شده شغل وکالت را از نزدیک نشان می‌دهد.",
  body: "وکالت فقط حضور در دادگاه و سخن گفتن در برابر قاضی نیست و بخش بزرگی از آن در سکوت دفتر، میان پرونده‌ها و در گفت‌وگو با موکلانی می‌گذرد که با نگرانی و پرسش‌های بسیار آمده‌اند.\n\nدر این کلیپ، همین پشت‌صحنه را ببینید؛ جایی که وکیل باید هم قانون را دقیق بشناسد، هم حرف موکل را با حوصله بشنود و هم برای هر قدم، راهی روشن و قابل پیگیری پیدا کند."
};
const item = { title: "پشت‌صحنه و واقعیت‌های شغل وکالت", desk_id: "desk-multimedia", desk_code: "multimedia", desk_title: "چندرسانه‌ای", production_format: "news" };

test("multimedia has no minimum or maximum word limit", () => {
  assert.equal(isMultimediaArticle(item), true);
  assert.equal(articleMinimumWords(item), 0);
  assert.equal(articleMaximumWords(item), null);
  assert.equal(articleMinimumWords({ desk_code: "rights" }), 250);
  assert.equal(articleMaximumWords({ desk_code: "rights" }), 520);
});

test("short clip text passes quality without forced legal citation", () => {
  const quality = assessDraftQuality(clip, item);
  assert.equal(quality.issues.includes("too_short"), false);
  assert.equal(quality.issues.includes("paragraph_count"), false);
  assert.equal(quality.issues.includes("missing_named_law"), false);
  assert.equal(quality.issues.includes("missing_closing_question"), false);
  assert.equal(quality.issues.includes("lead_missing_lead_in"), false);
});

test("long clip text is not rejected for length", () => {
  const longBody = Array.from({ length: 12 }, (_, i) =>
    `در بخش ${i + 1} این روایت، وکیل با پرونده‌ای تازه روبه‌رو می‌شود و باید میان اسناد، مهلت‌ها و نگرانی موکل، راهی دقیق و آرام برای ادامه کار پیدا کند تا هیچ حقی در شتاب روزمره گم نشود.`
  ).join("\n\n");
  const quality = assessDraftQuality({ ...clip, body: longBody }, item);
  assert.equal(quality.issues.includes("too_long"), false);
  assert.equal(quality.issues.includes("paragraph_count"), false);
});

test("manual subject production starts server-side and falls back to editor idea", () => {
  assert.match(index, /produceManualSubjectArticle\(env, manualArticleId\)/);
  assert.match(drafts, /export async function produceManualSubjectArticle/);
  assert.match(drafts, /if \(!research\.ok\) return fallback\(research\.error/);
  assert.match(drafts, /catch \(error\) \{ return fallback\("جست‌وجوی اینترنتی سوژه انجام نشد/);
  assert.match(drafts, /markManualSubjectWaiting/);
  assert.match(drafts, /قدم بعدی تولید مجدد از همین پرونده یا تکمیل دستی متن است/);
});

test("panel editor does not block multimedia below 250 words", () => {
  assert.match(panel, /function isMultimediaArticle\(a\)/);
  assert.match(panel, /function minimumWords\(a\)\{return isMultimediaArticle\(a\)\?0:/);
});
