import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("shared delete button: consistent label, two-tap confirm, all kinds", () => {
  assert.match(panel, /function deleteItemButton\(opts\)/);
  assert.match(panel, /class:"btn danger item-delete-action"/);
  assert.match(panel, /برای حذف قطعی دوباره بزنید/);
  assert.match(panel, /kind==="article"\)call=api\("\/api\/articles\/delete"/);
  assert.match(panel, /kind==="idea"\)call=api\("\/api\/story-ideas\/"\+encodeURIComponent\(opts\.id\),"DELETE"/);
  assert.match(panel, /kind==="radar"\)call=api\("\/api\/radar\/items\/"\+encodeURIComponent\(opts\.id\)\+"\/dismiss"/);
  assert.match(panel, /api\("\/api\/final-approval\/reject"/);
});

test("delete under every item surface", () => {
  const surfaces = [
    // ideas list, recent ideas, idea detail
    /canDeleteIdeaItem\(item\)\)actions\.appendChild\(deleteItemButton\(\{kind:"idea"/,
    /canDeleteIdeaItem\(item\)\)row\.appendChild\(deleteItemButton\(\{kind:"idea"/,
    /canDeleteIdeaItem\(item\)\)actionBar\.appendChild\(deleteItemButton\(\{kind:"idea"/,
    // essays, final approval, dashboard selected process
    /canDeleteArticleItem\(a\)\)bar\.appendChild\(deleteItemButton\(\{kind:"article"/,
    /a\.id\?canDeleteArticleItem\(a\):canRejectFinal\(a\.desk_id\)\)bar\.appendChild\(deleteItemButton/,
    /canDeleteIdeaItem\(\{desk_id:it\.desk_id\}\)\)card\.appendChild\(deleteItemButton\(\{kind:"idea",id:it\.idea_id/,
    // radar card, fact check, editorial review, instagram
    /var cardReject=deleteItemButton\(\{kind:"radar",id:item\.id/,
    /canDeleteArticleItem\(a\)\)card\.appendChild\(deleteItemButton\(\{kind:"article",id:a\.id,onDone:function\(\)\{loadArticles\(\)\}\}\)/,
    /x\.article_id\?canDeleteArticleItem\(\{status:x\.article_status,desk_id:x\.desk_id\}\)/,
    /item\.article_id&&canDeleteArticleItem\(\{status:item\.article_status,desk_id:item\.article_desk_id\}\)/,
    // workflow cards, automatic bank, smart list, articles list, editor
    /deleteItemButton\(w\.article_id\?\{kind:"article",id:w\.article_id/,
    /var btn=deleteItemButton\(\{kind:"radar",id:item\.id,onDone:function\(\)\{allItems=/,
    /smartCard\.appendChild\(deleteItemButton\(\{kind:"article",id:x\.article_id/,
    /draft-delete-action item-delete-action/,
    /deletePublishedBtn\.hidden=!canDeleteArticleItem\(a\)/,
  ];
  for (const re of surfaces) assert.match(panel, re, String(re));
});

test("server: DELETE story-idea closes idea, workflow, queue, radar and audits", () => {
  assert.match(index, /if \(sm && method === "DELETE"\)/);
  assert.match(index, /story_idea_deleted/);
  assert.match(index, /deletePublishedArticle\(env,actor,linked\.id\)/);
  assert.match(index, /UPDATE radar_items SET status='dismissed' WHERE story_idea_id=\?/);
  assert.match(index, /این سوژه خارج از دپارتمان یا پرونده‌های شماست/);
});

test("instagram state carries article id for delete", () => {
  assert.match(index, /a\.id article_id,a\.status article_status,a\.desk_id article_desk_id FROM instagram_publications ip LEFT JOIN articles a ON a\.slug=ip\.slug/);
});
