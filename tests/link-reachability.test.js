import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fetchReachable } from "../src/index.js";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const OHCHR = "https://www.ohchr.org/en/instruments-mechanisms/instruments/international-covenant-economic-social-and-cultural-rights";

function mockFetch(status, finalUrl) {
  return async () => ({ ok: status >= 200 && status < 300, status, url: finalUrl || OHCHR });
}

test("a 403 from a bot-blocking official site counts as reachable, not broken", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = mockFetch(403);
  try {
    assert.equal(await fetchReachable(OHCHR), true);
  } finally {
    globalThis.fetch = original;
  }
});

test("a 200 response is reachable and a 404 is not", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = mockFetch(200);
  try { assert.equal(await fetchReachable(OHCHR), true); } finally { globalThis.fetch = original; }
  globalThis.fetch = mockFetch(404);
  try { assert.equal(await fetchReachable(OHCHR), false); } finally { globalThis.fetch = original; }
});

test("a non-HTTPS final URL after redirect is not reachable", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = mockFetch(200, "http://example.com/x");
  try { assert.equal(await fetchReachable(OHCHR), false); } finally { globalThis.fetch = original; }
});

test("publication readiness uses parallel cached reachable checks for sources and evidence", () => {
  assert.match(index, /reachableCached\(check\.url\)/);
  assert.match(index, /Promise\.all\(sourceChecks\.map/);
  assert.match(index, /result\.reachable \? 5 \* 60 \* 1000 : 60 \* 1000/);
  assert.match(index, /opts\.live !== false/);
  assert.match(index, /\{live:false,editorialApproval:saveEditorialPath,manualSubjectLead:saveApprovalContext\.manualSubjectLead\}/);
  assert.match(index, /user-agent.*Mozilla\/5\.0/);
});
