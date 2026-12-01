import assert from "node:assert/strict";
import test from "node:test";
import {
  getCohortAssignmentsForWeek,
  getItemsForCohortWeek,
  getShootingCohortWeekNumber,
} from "../client/src/lib/shooting-cohort-week";

const cohortStart = "2026-12-01T00:00:00.000Z";

test("cohort activity maps to the correct week and clamps to the eight-week program", () => {
  assert.equal(getShootingCohortWeekNumber(cohortStart, cohortStart), 1);
  assert.equal(getShootingCohortWeekNumber("2026-12-07T23:59:59.000Z", cohortStart), 1);
  assert.equal(getShootingCohortWeekNumber("2026-12-08T00:00:00.000Z", cohortStart), 2);
  assert.equal(getShootingCohortWeekNumber("2027-01-26T00:00:00.000Z", cohortStart), 8);
  assert.equal(getShootingCohortWeekNumber("not-a-date", cohortStart), null);
});

test("selecting Week 1 returns its assignments while the player is in a later week", () => {
  const assignments = [
    { workoutId: "week-1", cohortWeek: 1, status: "assigned", createdAt: "2026-12-02T00:00:00.000Z" },
    { workoutId: "week-4", cohortWeek: 4, status: "assigned", createdAt: "2026-12-23T00:00:00.000Z" },
    { workoutId: "cancelled", cohortWeek: 1, status: "cancelled", createdAt: "2026-12-03T00:00:00.000Z" },
  ];

  assert.deepEqual(getCohortAssignmentsForWeek(assignments, 1).map(({ workoutId }) => workoutId), ["week-1"]);
  assert.deepEqual(getCohortAssignmentsForWeek(assignments, 4).map(({ workoutId }) => workoutId), ["week-4"]);
});

test("legacy unscheduled workouts remain available when the selected week has none", () => {
  const assignments = [
    { workoutId: "scheduled", cohortWeek: 4, status: "assigned", createdAt: "2026-12-23T00:00:00.000Z" },
    { workoutId: "legacy", cohortWeek: null, status: "assigned", createdAt: "2026-12-03T00:00:00.000Z" },
  ];

  assert.deepEqual(getCohortAssignmentsForWeek(assignments, 1).map(({ workoutId }) => workoutId), ["legacy"]);
});

test("film records can be filtered by their upload or send week", () => {
  const clips = [
    { id: "one", createdAt: "2026-12-05T12:00:00.000Z" },
    { id: "two", createdAt: "2026-12-12T12:00:00.000Z" },
  ];

  assert.deepEqual(getItemsForCohortWeek(clips, cohortStart, 1).map(({ id }) => id), ["one"]);
  assert.deepEqual(getItemsForCohortWeek(clips, cohortStart, 2).map(({ id }) => id), ["two"]);
});

test("saved clip week takes precedence over recalculating from its timestamp", () => {
  const clips = [
    { id: "saved-week", createdAt: "2026-01-02T00:00:00.000Z", cohortWeek: 3 },
  ];

  assert.deepEqual(getItemsForCohortWeek(clips, "2026-01-01T00:00:00.000Z", 3).map(({ id }) => id), ["saved-week"]);
  assert.deepEqual(getItemsForCohortWeek(clips, "2026-01-01T00:00:00.000Z", 1), []);
});
