import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

test("isolated finance schema contract", () => {
  const output = execFileSync("python3", ["finance/tests/validate_schema.py"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
  assert.match(output, /PASS: finance schema/);
});
