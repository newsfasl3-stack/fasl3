import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));

test("header, utility bar, footer and bottom nav use deep navy #013765", () => {
  assert.match(home, /\.utility\{background:#013765!important;color:#e6f0f7!important/);
  assert.match(home, /\.masthead\{background:#013765!important;color:#fff!important/);
  assert.match(home, /footer\{background:#013765!important;color:#e6f0f7!important/);
  assert.match(home, /footer \.footer-brand\{color:#fff!important\}/);
  assert.match(home, /footer \.footer-grid p\{color:#d7e6f2!important\}/);
  assert.match(home, /\.bottom-nav\{[^}]*background:rgba\(1,55,101,\.98\)!important/);
  assert.match(home, /<meta name="theme-color" content="#013765">/);
  assert.equal(manifest.theme_color, "#013765");
  assert.equal(manifest.background_color, "#013765");
});
