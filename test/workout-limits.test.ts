import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FREE_SAVED_WORKOUT_LIMIT,
  countSavedWorkouts,
  getSavedWorkoutLimit,
  isFreeWorkoutLibraryWorkout,
  isAtSavedWorkoutLimit,
  isProPlan,
  isWorkoutBuilderDrillLocked,
  isWorkoutLibraryLocked,
} from "../shared/workout-limits";
import {
  DAY_TWO_RANGE_WORKOUT_ID,
  DAY_THREE_VOLUME_WORKOUT_ID,
  DAY_FIVE_GAME_LIKE_WORKOUT_ID,
  SHOOTING_BASELINE_WORKOUT_ID,
} from "../shared/onboarding-workout-ids";

test("free users can access only the original four PLAYR1 library workouts", () => {
  for (const workoutId of [
    DAY_TWO_RANGE_WORKOUT_ID,
    DAY_THREE_VOLUME_WORKOUT_ID,
    DAY_FIVE_GAME_LIKE_WORKOUT_ID,
    SHOOTING_BASELINE_WORKOUT_ID,
  ]) {
    assert.equal(isFreeWorkoutLibraryWorkout(workoutId), true);
  }

  assert.equal(isFreeWorkoutLibraryWorkout("new-playr1-workout"), false);
  assert.equal(isFreeWorkoutLibraryWorkout("user-created-workout"), false);
});

test("free players see Pro workouts as locked while Pro, admins, and owners can access them", () => {
  assert.equal(isWorkoutLibraryLocked("new-playr1-workout", false, false, false), true);
  assert.equal(isWorkoutLibraryLocked(DAY_TWO_RANGE_WORKOUT_ID, false, false, false), false);
  assert.equal(isWorkoutLibraryLocked("new-playr1-workout", true, false, false), false);
  assert.equal(isWorkoutLibraryLocked("new-playr1-workout", false, true, false), false);
  assert.equal(isWorkoutLibraryLocked("new-playr1-workout", false, false, true), false);
});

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