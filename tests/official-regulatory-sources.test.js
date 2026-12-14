import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const migration = readFileSync(
  new URL("../migrations/0079_official_regulatory_radar_sources.sql", import.meta.url),
  "utf8",
);

const OFFICIAL = [
  "radar-seed-rrk",
  "radar-seed-qavanin",
  "radar-seed-dotic",
  "radar-seed-dolat",
  "radar-seed-mizan",
  "radar-seed-sccr",
  "radar-seed-intamedia",
  "radar-seed-tax",
];

test("official regulatory sources are seeded first with high priority", () => {
  const listStart = radar.indexOf("RECOMMENDED_RADAR_SOURCES");
  const firstOther = radar.indexOf("radar-seed-ibanet");
  for (const id of OFFICIAL) {
    const at = radar.indexOf(id);
    assert.ok(at > listStart, `${id} present in seed list`);
    assert.ok(at < firstOther, `${id} seeded before other sources`);
    assert.equal(radar.split(id).length - 1, 1, `${id} appears once`);
    assert.ok(migration.includes(id), `${id} in migration 0079`);
  }
});
