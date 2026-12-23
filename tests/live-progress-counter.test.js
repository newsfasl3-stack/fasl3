import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

/* ---------- اجرای واقعی توابع شمارنده با DOM ساختگی ---------- */
function makeNode(tag, attrs, children) {
  const node = {
    tag, attrs: attrs || {}, children: [], className: (attrs && attrs.class) || "", textContent: "", isConnected: false,
    appendChild(child) { this.children.push(child); return child; }
  };
  for (const child of children || []) if (child != null) node.children.push(child);
  return node;
}
const faText = (value) => String(value ?? "").replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const fa = (n) => faText(Math.floor(Number(n)));

function loadLive() {
  const start = panel.indexOf("/* شمارنده زنده فعالیت */");
  const end = panel.indexOf("function shamsiToIso(value){");
  assert.ok(start > 0 && end > start);
  const timers = { set: 0, cleared: 0 };
  const api = new Function(
    "h", "faText", "fa", "setInterval", "clearInterval",
    `${panel.slice(start, end)}; return { serverTimeMs, liveClock, liveAgo, livePaint, liveTick, liveActivityBadge, state: () => ({ count: liveBadges.length, timer: liveTimer }), STALE: LIVE_STALE_MS };`
  )(makeNode, faText, fa, () => { timers.set += 1; return 7; }, () => { timers.cleared += 1; });
  return { ...api, timers };
}

const NOW = Date.parse("2026-12-12T10:00:00.000Z");
const iso = (secondsAgo) => new Date(NOW - secondsAgo * 1000).toISOString();

test("server timestamps in ISO and SQLite formats are both read as UTC", () => {
  const { serverTimeMs } = loadLive();
  assert.equal(serverTimeMs("2026-12-12T10:00:00.000Z"), NOW);
  assert.equal(serverTimeMs("2026-12-12 10:00:00"), NOW);
  assert.ok(Number.isNaN(serverTimeMs("")));
  assert.ok(Number.isNaN(serverTimeMs("not a date")));
});

test("elapsed clock and idle age are formatted in Persian digits", () => {
  const { liveClock, liveAgo } = loadLive();
  assert.equal(liveClock(0), "۰۰:۰۰");
  assert.equal(liveClock(154000), "۰۲:۳۴");
  assert.equal(liveClock(3725000), "۱:۰۲:۰۵");
  assert.equal(liveAgo(12000), "۱۲ ثانیه");
  assert.equal(liveAgo(125000), "۲ دقیقه");
  assert.equal(liveAgo(7300000), "۲ ساعت");
});

test("an active run shows elapsed time and last update age without a warning", () => {
  const { liveActivityBadge, livePaint } = loadLive();
  const badge = liveActivityBadge(iso(154), iso(12));
  const painted = { node: badge, text: badge.children[1] };
  const b = { node: badge, text: badge.children[1], started: Date.parse(iso(154)), updated: Date.parse(iso(12)) };
  livePaint(b, NOW);
  assert.equal(badge.className, "live-activity");
  assert.ok(painted.text.textContent.includes("زمان سپری‌شده ۰۲:۳۴"));
  assert.ok(painted.text.textContent.includes("آخرین به‌روزرسانی ۱۲ ثانیه پیش"));
});

test("a run without any update for 2 minutes is flagged as possibly stopped", () => {
  const { livePaint, STALE } = loadLive();
  assert.equal(STALE, 2 * 60 * 1000);
  const node = makeNode("div", { class: "live-activity" }, []);
  const text = makeNode("span", {}, []);
  const b = { node, text, started: NOW - 20 * 60 * 1000, updated: NOW - 6 * 60 * 1000 };
  livePaint(b, NOW);
  assert.equal(node.className, "live-activity stale");
  assert.ok(text.textContent.includes("پردازش از سقف معقول گذشت"));
  assert.ok(text.textContent.includes("وضعیت واقعی و قدم بعدی"));
  b.started = NOW - 3 * 60 * 1000;
  b.updated = NOW - 1 * 60 * 1000;
  livePaint(b, NOW);
  assert.equal(node.className, "live-activity");
});

test("a future timestamp (clock skew) never produces a negative or stale reading", () => {
  const { livePaint } = loadLive();
  const node = makeNode("div", {}, []), text = makeNode("span", {}, []);
  livePaint({ node, text, started: NOW + 60000, updated: NOW + 60000 }, NOW);
  assert.equal(node.className, "live-activity");
  assert.ok(text.textContent.includes("۰۰:۰۰"));
});

test("badges without usable timestamps are not shown", () => {
  const { liveActivityBadge } = loadLive();
  assert.equal(liveActivityBadge("", ""), null);
  assert.equal(liveActivityBadge(undefined, "garbage"), null);
});

test("one shared timer ticks only connected badges and stops when none remain", () => {
  const live = loadLive();
  const first = live.liveActivityBadge(iso(30), iso(5));
  const second = live.liveActivityBadge(iso(60), iso(5));
  assert.equal(live.timers.set, 1, "a single interval serves every badge");
  assert.equal(live.state().count, 2);
  first.isConnected = true;
  live.liveTick();
  assert.equal(live.state().count, 1, "detached badges are dropped");
  assert.equal(live.timers.cleared, 0);
  first.isConnected = false;
  live.liveTick();
  assert.equal(live.state().count, 0);
  assert.equal(live.timers.cleared, 1, "timer stops when no badge is on screen");
  assert.equal(second.isConnected, false);
});

/* ---------- جای‌گذاری در صفحه‌ها ---------- */
test("the counter is shown on running workflow cards, article cards, the article page and the draft wait", () => {
  const runCard = panel.slice(panel.indexOf("function workflowRunCard(w){"), panel.indexOf("function publicationAutomationControls"));
  assert.ok(runCard.includes('if(w.status==="in_progress"){var runBadge=liveActivityBadge(w.created_at,w.updated_at)'));
  const articleProgress = panel.slice(panel.indexOf("function articleThreeStageProgressView"), panel.indexOf("function articleThreeStageProgressView") + 600);
  assert.ok(articleProgress.includes('workflow.status==="in_progress"') && articleProgress.includes("liveActivityBadge(workflow.created_at,workflow.updated_at)"));
  const detail = panel.slice(panel.indexOf("function articleDetailView(box,id){"), panel.indexOf("function articleDetailView(box,id){") + 20000);
  assert.ok(detail.includes('if(w&&w.status==="in_progress"){var detailBadge=liveActivityBadge(w.created_at,w.updated_at)'));
  assert.ok(detail.includes("draftStartedAt=new Date().toISOString();setDraftBadge(null);waitForDraft(0)"));
  assert.ok(detail.includes("setDraftBadge(flow);makeDraft.textContent="));
  assert.ok(detail.includes("if(attempt>=24){clearDraftBadge();"));
});

test("styles define the pulsing dot, the stale warning and respect reduced motion", () => {
  assert.ok(panel.includes(".live-activity{display:flex"));
  assert.ok(panel.includes(".live-activity.stale{"));
  assert.ok(panel.includes("@keyframes livePulse"));
  assert.ok(panel.includes("@media(prefers-reduced-motion:reduce){.live-dot{animation:none}}"));
});

test("the counter does not change workflow logic or publication rules", () => {
  assert.ok(!panel.slice(panel.indexOf("/* شمارنده زنده فعالیت */"), panel.indexOf("function shamsiToIso(value){")).includes("api("));
  assert.ok(panel.includes('{status:"published",explicit_publish:true'));
});
