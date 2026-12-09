import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");

test("selected Telegram radar subjects can be forwarded to the editorial desk", () => {
  assert.match(radar, /callback_data:"forward:"\+item\.id/);
  assert.match(radar, /if\(p\[0\]==="forward"/);
  assert.match(radar, /async function tgForwardSelectedItem/);
});

test("forwarding resolves the AI-assigned active editorial department", () => {
  assert.match(radar, /const deskCodes=\{citizenship:"rights",society:"society",education:"education-public",business:"economy",multimedia:"multimedia",international:"world"\}/);
  assert.match(radar, /o\.unit_type='editorial' AND o\.is_active=1/);
  assert.match(radar, /دپارتمان مقصد/);
});

test("forwarding is idempotent and only accepts selected radar subjects", () => {
  assert.match(radar, /status==='reviewing' AND story_idea_id IS NULL/);
  assert.match(radar, /INSERT INTO story_ideas[\s\S]*WHERE EXISTS \(SELECT 1 FROM radar_items WHERE id=\? AND story_idea_id=\?\)/);
  assert.match(radar, /status==="promoted"&&item\.story_idea_id/);
});

test("forwarding does not approve or publish a story", () => {
  const start = radar.indexOf("async function tgForwardSelectedItem");
  const end = radar.indexOf("async function tgShowFlow", start);
  const handler = radar.slice(start, end);
  assert.doesNotMatch(handler, /runAutoPublication|UPDATE articles|status='published'|decision.*approve/);
  assert.match(handler, /مرحله بعد: بررسی و تدوین طبق گردش کار تحریریه/);
});
