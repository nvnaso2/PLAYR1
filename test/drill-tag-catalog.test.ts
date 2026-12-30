import assert from "node:assert/strict";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS, isCatalogDrill, LEGACY_ADMIN_CATALOG_IDS } from "../shared/drill-tag-catalog";

test("drill tag catalog uses the curated set of 164 unique drills", () => {
  assert.equal(DRILL_TAG_CATALOG_IDS.size, 164);
});

test("admin-created global drills join the catalog without admitting private or AI drills", () => {
  assert.equal(isCatalogDrill({ id: "new-admin-drill", userId: null, isCatalog: true }), true);
  assert.equal(isCatalogDrill({ id: [...LEGACY_ADMIN_CATALOG_IDS][0], userId: null }), true);
  assert.equal(isCatalogDrill({ id: "old-global-drill", userId: null }), false);
  assert.equal(isCatalogDrill({ id: "private-drill", userId: "player-1", isCatalog: true }), false);
  assert.equal(isCatalogDrill({ id: "ai-drill", userId: null, isCatalog: true, isAiGenerated: true }), false);
});
