import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0212_manual_drafts_and_attachments.sql", import.meta.url), "utf8");

test("manual draft can be saved incomplete without entering the workflow", () => {
  assert.ok(migration.includes("manual_draft"));
  assert.ok(migration.includes("article_attachments"));
  // خبر دستی ناقص: تیتر/متن اجباری نیست، وضعیت draft، بدون صف تحریریه
  assert.ok(index.includes("saveAsDraft=b.save_as_draft===true"));
  assert.ok(index.includes('const articleStatus=saveAsDraft?"draft":informationalManual?"editing":"fact_check"'));
  assert.ok(index.includes("if (!saveAsDraft) await env.DB.prepare(\"INSERT INTO editorial_review_queue"));
  assert.ok(index.includes("پیش‌نویس بدون عنوان"));
  // مقاله دستی هم پیش‌نویس می‌شود
  assert.ok(index.includes('const essayStatus = saveAsDraft ? "draft" : "editing"'));
  assert.ok(index.includes("if (!saveAsDraft && (!title || !body))"));
});

test("my drafts list is owner-scoped and senior manager sees all", () => {
  assert.ok(index.includes('status === "my_drafts"'));
  assert.ok(index.includes("a.manual_draft=1 AND a.status='draft'"));
  assert.ok(index.includes("if (!isSeniorManager(actor)) { where.push(\"a.author_id=?\")"));
  assert.ok(panel.includes('h("option",{value:"my_drafts"},["پیش‌نویس‌های من"])'));
});

test("panel has clear draft save buttons and reopen path with photo, video and file", () => {
  assert.ok(panel.includes('"ذخیره پیش‌نویس"'));
  assert.ok(panel.includes("draft-save-action"));
  assert.ok(panel.includes("save_as_draft:draftMode"));
  assert.ok(panel.includes("ادامه پیش‌نویس و افزودن عکس، ویدیو یا فایل"));
  // پیش‌نویس دستی زیر حداقل واژه هم در ویرایشگر باز می‌شود، نه فقط تولید مجدد
  assert.ok(panel.includes("!a.manual_draft&&![\"published\",\"corrected\",\"archived\"]"));
  // هر دو دکمه ویدیو و سقف ۳۰۰ مگابایت سر جایشان است
  assert.ok(panel.includes("انتخاب ویدیو از گالری"));
  assert.ok(panel.includes("انتخاب فایل پیوست ویدیو"));
  assert.ok(panel.includes("VIDEO_MAX_BYTES=300*1024*1024"));
  // فایل پیوست عمومی
  assert.ok(panel.includes("uploadAttachment"));
  assert.ok(panel.includes("انتخاب فایل پیوست"));
  assert.ok(index.includes("/attachments"));
  assert.ok(home.includes("article-attachments")); // فایل پیوست داخل «منابع و مستندات»
});

test("publishing a draft still requires senior approval for others and banned stays blocked", () => {
  // انتشار خبر دیگران همچنان به صف مدیر ارشد می‌رود
  assert.ok(index.includes("SENIOR_APPROVAL_REASON"));
  assert.ok(index.includes('status:\"waiting_manager\"'));
  // دسته ممنوعه در ذخیره پیش‌نویس هم مسدود است
  assert.ok(index.includes('if(preRisk.classification==="blocked")return json({error:preRisk.reason,classification:"blocked"},409)'));
  // ذخیره پیش‌نویس روی خبر منتشرشده اعمال نمی‌شود
  assert.ok(index.includes('const saveAsDraft=b.save_as_draft===true&&!["published","corrected","archived"].includes(old.status)'));
});
