import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fableAiHourlyBudgetExceeded } from "../src/ai-provider.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const vision = readFileSync(new URL("../src/image-vision.js", import.meta.url), "utf8");

function envWithCost(cost, cap) {
  return {
    FABLEAI_HOURLY_ESTIMATED_CAP_USD: cap,
    DB: { prepare: () => ({ bind: () => ({ first: async () => ({ cost }) }) }) }
  };
}

test("hourly FableAI budget guard trips at the cap and not below", async () => {
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(2.99)), false);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(3)), true);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(58.62)), true);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(4, "5")), false);
  assert.equal(await fableAiHourlyBudgetExceeded({}), false);
});

test("draft failures count toward per-run and daily production limits", () => {
  assert.ok(drafts.includes("action IN ('ai_draft_created','ai_draft_failed')"));
  assert.ok(drafts.includes("if (created + failed >= Math.min(perRun, room)) break;"));
  assert.ok(drafts.includes("expansion < 2"));
});

test("vision checks are cost-bounded", () => {
  assert.ok(vision.includes("VISUAL_IMAGE_DEFAULT_MAX_CHECKS = 3"));
  assert.ok(vision.includes("VISUAL_THUMBNAIL_WIDTH = 192"));
  assert.ok(vision.includes("VISUAL_THUMBNAIL_MAX_BYTES = 32 * 1024"));
});
