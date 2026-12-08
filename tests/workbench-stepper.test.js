import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("workbench stepper scrolls to its section instead of switching to a dead tab", () => {
  // The stepper used to set S.tab to ideas/radar/articles/factcheck/finalapproval,
  // which appView resets to dashboard because those are not nav tabs — so the
  // click bounced the user away from the workbench instead of going to the stage.
  assert.match(panel, /scrollIntoView\(\{behavior:"smooth",block:"start"\}\)/);
  assert.doesNotMatch(panel, /S\.tab=s\[2\];render\(\)/);
});

test("stepper on the dashboard navigates to the workbench, then scrolls to the stage", () => {
  // The stepper lives on the dashboard, but its target sections only exist in
  // the publication workbench — so a bare scrollIntoView on the dashboard finds
  // nothing. Clicking a step must go to the workbench first, then scroll once
  // the sections exist.
  assert.match(panel, /S\.pendingSectionScroll=s\[2\]/);
  assert.match(panel, /setTab\("publication"\)/);
  assert.match(panel, /pendingSectionScroll/);
  assert.match(panel, /document\.getElementById\(pendingSection\)/);
});

test("each workbench section has a stable id the stepper can scroll to", () => {
  for (const id of ["ws-radar", "ws-articles", "ws-factcheck", "ws-finalapproval", "ws-editorialreview"]) {
    assert.ok(panel.includes(`section("${id}",`), `missing workbench section ${id}`);
  }
  assert.match(panel, /\["۱","انتخاب سوژه","ws-radar"\]/);
  assert.match(panel, /\["۳","تدوین خبر","ws-articles"\]/);
  assert.match(panel, /\["۴","راستی‌آزمایی","ws-factcheck"\]/);
  assert.match(panel, /\["۵","بازبینی و تأیید","ws-finalapproval"\]/);
});
