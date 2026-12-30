import assert from "node:assert/strict";
import test from "node:test";
import {
  filterOutSavedCatalogCopies,
  getWorkoutLibraryVisibleDrills,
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

test("My Workouts excludes copies saved from the PLAYR1 catalog", () => {
  const authoredWorkout = { id: "player-created" };
  const savedCatalogCopy = { id: "saved-copy" };

  assert.deepEqual(
    filterOutSavedCatalogCopies(
      [authoredWorkout, savedCatalogCopy],
      [{ savedCopyId: savedCatalogCopy.id }],
    ),
    [authoredWorkout],
  );
});

test("missing catalog-copy matches leave player-created workouts visible", () => {
  const authoredWorkouts = [{ id: "first" }, { id: "second" }];

  assert.deepEqual(
    filterOutSavedCatalogCopies(authoredWorkouts, [{ savedCopyId: null }, {}]),
    authoredWorkouts,
  );
});

test("locked workout cards expose only their cover drills as a teaser", () => {
  const drills = ["first drill", "second drill", "third drill", "fourth drill"];

  assert.deepEqual(getWorkoutLibraryVisibleDrills(drills, true), ["first drill", "second drill", "third drill"]);
  assert.deepEqual(getWorkoutLibraryVisibleDrills(drills, false), drills);
});
