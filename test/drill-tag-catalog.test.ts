import assert from "node:assert/strict";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS } from "../client/src/lib/drill-tag-catalog";

test("drill tag catalog uses the curated set of 163 unique drills", () => {
  assert.equal(DRILL_TAG_CATALOG_IDS.size, 163);
});
