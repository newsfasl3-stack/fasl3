import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("AI dashboard money formatter rounds display to two decimals only", () => {
  const match = panel.match(/function money\(value\)\{return "\$"\+\s*Number\(value\|\|0\)\.toFixed\((\d+)\)\}/);
  assert.ok(match, "money formatter found in panel.js");
  assert.equal(match[1], "2");
  const money = (value) => "$" + Number(value || 0).toFixed(2);
  assert.equal(money(0.4605), "$0.46");
  assert.equal(money(99.5395), "$99.54");
  assert.equal(money(0), "$0.00");
  assert.equal(money(100), "$100.00");
});

test("all AI dashboard amounts go through the two-decimal formatter", () => {
  for (const field of ["money(t.today_cost)", "money(t.month_cost)", "money(t.total_cost)", "money(row.total_cost)"]) {
    assert.ok(panel.includes(field), field);
  }
  assert.ok(panel.includes("money(Math.max(0,(Number(c.spend_limit_usd)>0?Number(c.spend_limit_usd):50)-Number(t.total_cost||0)))"), "remaining balance uses configured 50 dollar cap, formatted");
  assert.ok(!panel.includes("toFixed(4)"), "no four-decimal display left");
});

test("no panel surface formats numbers with more than two decimals", () => {
  const srcDir = new URL("../src/", import.meta.url);
  for (const name of readdirSync(srcDir)) {
    if (!name.endsWith(".js")) continue;
    const code = readFileSync(new URL(name, srcDir), "utf8");
    assert.ok(!/toFixed\([3-9]\)/.test(code), name + " has no toFixed(>2)");
  }
  const finance = readFileSync(new URL("../src/finance-panel.js", import.meta.url), "utf8");
  assert.ok(finance.includes('Math.round(Number(v||0)/10)'), "finance amounts display as whole toman");
});
