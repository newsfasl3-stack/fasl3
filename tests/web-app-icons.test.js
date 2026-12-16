import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));

function pngSize(path) {
  const bytes = readFileSync(new URL(path, import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("web app icons use cache-busted main logo assets", () => {
  assert.deepEqual(pngSize("../public/apple-touch-icon.png"), [180, 180]);
  assert.deepEqual(pngSize("../public/icon-192.png"), [192, 192]);
  assert.deepEqual(pngSize("../public/icon-512.png"), [512, 512]);
  assert.deepEqual(pngSize("../public/icon-maskable-192.png"), [192, 192]);
  assert.deepEqual(pngSize("../public/icon-maskable-512.png"), [512, 512]);
  assert.match(home, /\/favicon\.ico\?v=5/);
  assert.match(home, /\/manifest\.webmanifest\?v=3/);
  assert.match(home, /\/apple-touch-icon\.png\?v=3/);
  for (const purpose of ["any", "maskable"]) {
    for (const sizes of ["192x192", "512x512"]) {
      assert.ok(manifest.icons.some((icon) => icon.purpose === purpose && icon.sizes === sizes && icon.src.endsWith("?v=3")));
    }
  }
});
