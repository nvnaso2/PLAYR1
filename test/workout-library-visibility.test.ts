import assert from "node:assert/strict";
import test from "node:test";
import {
  isAnalyticsDemoWorkoutId,
  normalizeWorkoutCopyTarget,
} from "../shared/workout-library-visibility";

test("analytics demo workouts are recognized by their stable IDs", () => {
  assert.equal(
    isAnalyticsDemoWorkoutId("playr1-demo-training-analytics-workout-defensive-engine"),
    true,
  );
  assert.equal(isAnalyticsDemoWorkoutId("playr1-onboarding-day3-volume-workout"), false);
});

test("workout copies omit zero or missing targets", () => {
  assert.equal(normalizeWorkoutCopyTarget(0), null);
  assert.equal(normalizeWorkoutCopyTarget(null), null);
  assert.equal(normalizeWorkoutCopyTarget(undefined), null);
  assert.equal(normalizeWorkoutCopyTarget(12), 12);
});
