import test from "node:test";
import assert from "node:assert/strict";
import { getEstimatedDrillDurationMinutes, getEstimatedDrillDurationSeconds } from "../shared/drill-duration";

test("ball-handling drill estimates are one minute regardless of stored duration", () => {
  assert.equal(getEstimatedDrillDurationSeconds({ category: "ball-handling", duration: 1800 }), 60);
  assert.equal(getEstimatedDrillDurationMinutes({ category: "ball-handling", duration: null }), 1);
});

test("other drill estimates continue to use their saved duration", () => {
  assert.equal(getEstimatedDrillDurationSeconds({ category: "shooting", duration: 90 }), 90);
  assert.equal(getEstimatedDrillDurationMinutes({ category: "shooting", duration: 90 }), 2);
  assert.equal(getEstimatedDrillDurationMinutes({ category: "shooting", duration: null }), null);
});
