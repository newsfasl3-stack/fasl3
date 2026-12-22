import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const member = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
test("عکس خوشامد تحریریه با نقش فعال و کامل در قاب دایره‌ای می‌آید", () => {
  assert.match(panel, /id:"welcome-photo"[^}]*width:84px;height:84px;aspect-ratio:1;border-radius:50%;border:3px solid #daa521/);
  assert.doesNotMatch(panel, /\["عکس شما"\]/);
  assert.match(panel, /photoHeaders\["x-active-role"\]=S\.activeRole/);
  assert.match(panel, /content-type.*startsWith\("image\/"\)/);
  assert.match(panel, /object-fit:cover;object-position:center/);
  assert.match(panel, /img\.alt=""/);
});
test("عکس شکسته در پیشخوان دیده نمی‌شود", () => {
  assert.match(member, /\.welcome \.photo\{[^}]*aspect-ratio:1;border-radius:50%;display:block;object-fit:cover;object-position:center/);
  assert.match(member, /img\.onerror=function\(\)\{img\.hidden=true/);
});
