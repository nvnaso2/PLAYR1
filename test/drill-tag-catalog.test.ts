import assert from "node:assert/strict";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";

test("drill tag catalog uses the curated set of 164 unique drills", () => {
  assert.equal(DRILL_TAG_CATALOG_IDS.size, 164);
});
