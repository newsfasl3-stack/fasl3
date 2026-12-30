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
  assert.ok(panel.includes('var imageReady=!!a.image_url'));
  assert.ok(panel.includes("عکس پیوست‌شده توسط دبیر پذیرفته شده است"));
  assert.ok(panel.includes('action:"attach_image"'));
  assert.ok(panel.includes('class:"article-image-preview"'));
});

test("the radar selection UI does not overwrite background workflow state after receiving a queued response", () => {
  assert.ok(panel.includes("if(result&&(result.queued||Number(result.created||0)>0))toast(\"مرحله اول ثبت شد؛ پردازش تدوین طبق گردش موجود ادامه می‌یابد."));
  assert.ok(!panel.includes('current_step:"در انتظار تکمیل تدوین"'));
});


test("article detail exposes subject/workflow ids and recovery uses the matching radar item", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const routeStart = index.indexOf("const artm = path.match");
  const routeEnd = index.indexOf("if (artm && method === \"DELETE\")", routeStart);
  const articleDetail = index.slice(routeStart, routeEnd);
  assert.ok(articleDetail.includes("w.radar_item_id"));
  const editor = panel.slice(panel.indexOf("function startDraft(a,"), panel.indexOf("function articleBodyPlainText"));
  assert.ok(editor.includes("if(!a.radar_item_id)"));
  assert.ok(editor.includes("pollDraft(0)"));
  assert.ok(editor.includes("radar_item_id:a.radar_item_id"));
});


test("manual subject production failure can be retried from the editor using the supported action", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.ok(index.includes("workflow_stop_code"));
  assert.ok(index.includes("workflow_stop_reason"));
  assert.ok(panel.includes("startDraft(currentArticle,true)"));
  assert.ok(panel.includes('action:"complete_short_draft",article_id:id'));
});
