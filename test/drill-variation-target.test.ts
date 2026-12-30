import assert from "node:assert/strict";
import test from "node:test";
import { getDrillVariationShotTarget } from "../client/src/lib/drill-variation-target";

test("variation labels route make-count goals to shots made", () => {
  assert.equal(getDrillVariationShotTarget("25 Makes"), "makes");
  assert.equal(getDrillVariationShotTarget("10 Make Free Throws"), "makes");
});

test("variation labels route shot-count goals to attempts", () => {
  assert.equal(getDrillVariationShotTarget("100 Shots"), "attempts");
  assert.equal(getDrillVariationShotTarget("40 Attempts"), "attempts");
});

test("variation labels without a shot unit keep the default target metric", () => {
  assert.equal(getDrillVariationShotTarget("40 Pull-Ups"), undefined);
  assert.equal(getDrillVariationShotTarget(null), undefined);
});
