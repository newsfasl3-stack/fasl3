import test from "node:test";
import assert from "node:assert/strict";
import { PANEL_HTML } from "../src/panel.js";

const form = PANEL_HTML.slice(PANEL_HTML.indexOf("function ideaForm(done)"), PANEL_HTML.indexOf("function appendFullArticleDetails"));

test("پس از ثبت سوژه، خطای مرحله بعد کاربر را به پرونده سوژه می‌برد و سوژه گم نمی‌شود", () => {
  assert.match(form, /made\.id=id/);
  assert.match(form, /سوژه ثبت شد، اما شروع تدوین کامل نشد/);
  assert.match(form, /done\(true,made\.id\);return;/);
});

test("ثبت دوباره پس از ثبت موفق سوژه تکراری نمی‌سازد", () => {
  assert.match(form, /made\.id\?Promise\.resolve\(\{story_idea:\{id:made\.id\}\}\)/);
});

test("پیام موفقیت محل پیش‌نویس و پرونده سوژه را می‌گوید", () => {
  assert.match(form, /خبرها ← پیش‌نویس و در گردش کار/);
  assert.match(form, /فیلتر «همه وضعیت‌ها»/);
});

test("صفحه ایجاد سوژه راهنمای مراحل و فهرست آخرین سوژه‌ها را دارد", () => {
  assert.match(PANEL_HTML, /function recentIdeasBox\(\)/);
  assert.match(PANEL_HTML, /box\.appendChild\(recentIdeasBox\(\)\)/);
  assert.match(PANEL_HTML, /منتشر نمی‌شود، مگر پس از تأیید نهایی شما/);
});

 
test("سوژه دستی پس از شروع تولید سمت سرور، درخواست تکراری فاقد شناسه رادار نمی‌فرستد", () => {
  const manualBranch = form.slice(form.indexOf("if(r.production&&r.production.manual)"), form.indexOf('status.textContent="منابع در حال بررسی'));
  assert.match(manualBranch, /r\.production&&r\.production\.manual/);
  assert.match(manualBranch, /done\(true,r\.id,articleId\);return/);
  assert.doesNotMatch(manualBranch, /\/api\/drafts\/run/);
  assert.match(form, /api\("\/api\/drafts\/run","POST",\{article_id:articleId\}\)/);
});
