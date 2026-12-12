import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FREE_SAVED_WORKOUT_LIMIT,
  countSavedWorkouts,
  getSavedWorkoutLimit,
  isAtSavedWorkoutLimit,
  isProPlan,
  isWorkoutBuilderDrillLocked,
} from "../shared/workout-limits";

test("free accounts can save up to three workouts", () => {
  const limit = getSavedWorkoutLimit("free");

  assert.equal(FREE_SAVED_WORKOUT_LIMIT, 3);
  assert.equal(limit, 3);
  assert.equal(isAtSavedWorkoutLimit(2, limit), false);
  assert.equal(isAtSavedWorkoutLimit(3, limit), true);
  assert.equal(isAtSavedWorkoutLimit(4, limit), true);
});

test("Pro and Pro Infinity accounts have no saved-workout limit", () => {
  for (const plan of ["pro", "pro-infinity"]) {
    assert.equal(isProPlan(plan), true);
    const limit = getSavedWorkoutLimit(plan);
    assert.equal(limit, null);
    assert.equal(isAtSavedWorkoutLimit(100, limit), false);
  }
});

test("Free workout previews expose the first drill and lock later drills", () => {
  assert.equal(isWorkoutBuilderDrillLocked("free", 0), false);
  assert.equal(isWorkoutBuilderDrillLocked("free", 1), true);
  assert.equal(isWorkoutBuilderDrillLocked("free", 4), true);
});

test("Pro workout previews keep every drill available", () => {
  for (const plan of ["pro", "pro-infinity"]) {
    assert.equal(isWorkoutBuilderDrillLocked(plan, 0), false);
    assert.equal(isWorkoutBuilderDrillLocked(plan, 1), false);
    assert.equal(isWorkoutBuilderDrillLocked(plan, 4), false);
  }
});

test("unknown or missing plans use the free saved-workout limit", () => {
  assert.equal(isProPlan(undefined), false);
  assert.equal(isProPlan("unknown"), false);
  assert.equal(getSavedWorkoutLimit(undefined), 3);
  assert.equal(getSavedWorkoutLimit("unknown"), 3);
});

test("coach-assigned workouts do not count toward a player's saved-workout limit", () => {
  assert.equal(countSavedWorkouts([
    { isAssigned: true },
    { isAssigned: false },
    {},
    { isAssigned: true },
  ]), 2);
});