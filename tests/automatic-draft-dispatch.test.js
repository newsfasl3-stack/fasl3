import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("the panel draft endpoint is routed to the background handler with the Worker execution context", () => {
  assert.ok(main.includes('pathname === "/api/drafts/run" || pathname === "/api/radar/drafts/run"'));
  assert.ok(main.includes("draftsFetch(request, env, ctx)"));
  assert.ok(!main.includes("draftsFetch(request, env);"));
});

test("an empty article detail page starts draft generation and polls the persisted article state", () => {
  assert.ok(panel.includes('api("/api/drafts/run","POST",{article_id:a.id})'));
  assert.ok(panel.includes("function waitForDraft(attempt)"));
  assert.ok(panel.includes('api("/api/articles/"+encodeURIComponent(a.id))'));
  assert.ok(panel.includes("در حال تولید متن و بررسی منابع"));
});

test("the article editor remains accessible while automatic image attachment is retried", () => {
  assert.ok(panel.includes('String(a.body||"").trim()&&a.image_url&&a.image_source_url&&a.image_license'));
  assert.ok(panel.includes("تصویر معتبر پیوست نشده است؛ سامانه در حال تلاش برای یافتن و پیوست خودکار تصویر مرتبط است."));
  assert.ok(panel.includes('action:"attach_image"'));
  assert.ok(panel.includes('class:"article-image-preview"'));
});

test("the radar selection UI does not overwrite background workflow state after receiving a queued response", () => {
  assert.ok(panel.includes("if(result&&(result.queued||Number(result.created||0)>0))toast(\"مرحله اول ثبت شد؛ پردازش تدوین طبق گردش موجود ادامه می‌یابد."));
  assert.ok(!panel.includes('current_step:"در انتظار تکمیل تدوین"'));
});
