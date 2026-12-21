import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RATE_CARD_1405_DRAFT, calculateContentFee } from "../src/finance-rates.js";

const base = {
  contributor_name: "همکار", title: "مطلب", content_code: "SHORT_NEWS",
  publish_date: "2026-12-22", editor_name: "دبیر", order_type: "official_order",
  editorial_approved: true, published: true,
  specialty_multiplier: 1.0, urgency_multiplier: 1.0
};

test("draft rate card has 11 inactive items with exact bounds", () => {
  assert.equal(RATE_CARD_1405_DRAFT.status, "draft");
  assert.equal(RATE_CARD_1405_DRAFT.is_enabled, false);
  assert.equal(RATE_CARD_1405_DRAFT.items.length, 11);
  assert.equal(RATE_CARD_1405_DRAFT.items[0].base_rate, 300000);
  assert.equal(RATE_CARD_1405_DRAFT.items[9].code, "VIDEO");
  assert.equal(RATE_CARD_1405_DRAFT.items[9].base_rate, 2200000);
  assert.equal(RATE_CARD_1405_DRAFT.settlement_cycle, "monthly");
});

test("formula applies multipliers and cap", () => {
  const r = calculateContentFee({ ...base, content_code: "ANALYTICAL_REPORT", specialty_multiplier: 1.2, urgency_multiplier: 1.2 });
  assert.equal(r.ok, true);
  assert.equal(r.final_fee_toman, 2160000);
  const capped = calculateContentFee({ ...base, specialty_multiplier: 1.2, urgency_multiplier: 1.2 });
  assert.equal(capped.final_fee_toman, 432000);
  const hardCap = calculateContentFee({ ...base, content_code: "VIDEO", specialty_multiplier: 1.2, urgency_multiplier: 1.2 });
  assert.equal(hardCap.final_fee_toman, 3168000);
});

test("no editorial approval or publication means zero fee", () => {
  assert.equal(calculateContentFee({ ...base, editorial_approved: false }).final_fee_toman, 0);
  assert.equal(calculateContentFee({ ...base, published: false }).final_fee_toman, 0);
});

test("required fields and multiplier ranges are validated", () => {
  assert.equal(calculateContentFee({ ...base, contributor_name: "" }).ok, false);
  assert.equal(calculateContentFee({ ...base, specialty_multiplier: 1.3 }).ok, false);
  assert.equal(calculateContentFee({ ...base, urgency_multiplier: 0.9 }).ok, false);
  assert.equal(calculateContentFee({ ...base, content_code: "UNKNOWN" }).ok, false);
  assert.equal(calculateContentFee({ ...base, order_type: "self" }).ok, false);
});

test("special mission override needs authorization and replaces cap", () => {
  assert.equal(calculateContentFee({ ...base, special_mission_override: 5000000 }).ok, false);
  const r = calculateContentFee({ ...base, special_mission_override: 5000000, special_mission_authorized: true });
  assert.equal(r.final_fee_toman, 5000000);
});

test("repurposed content creates no new fee unless independent production approved", () => {
  assert.equal(calculateContentFee({ ...base, is_repurposed: true }).final_fee_toman, 0);
  assert.equal(calculateContentFee({ ...base, is_repurposed: true, independent_production_approved: true }).final_fee_toman, 300000);
});

test("seed migration is draft and disabled, no payment created", () => {
  const sql = readFileSync(new URL("../migrations/0172_finance_rate_card_1405_draft.sql", import.meta.url), "utf8");
  assert.match(sql, /'draft'/);
  assert.match(sql, /multiplier_basis,is_enabled/);
  assert.match(sql, /'specialty_x_urgency', 0/);
  assert.doesNotMatch(sql, /fin_payments|status='approved'|is_enabled=1/);
  for (const item of RATE_CARD_1405_DRAFT.items) assert.ok(sql.includes(item.code), item.code);
});
