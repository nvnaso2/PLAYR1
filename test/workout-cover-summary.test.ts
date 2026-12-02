import assert from "node:assert/strict";
import test from "node:test";
import { getWorkoutCoverSummary } from "../client/src/lib/workout-cover-summary";

test("workout cover totals only complete shooting targets", () => {
  const drills = [
    { drill: { trackShots: true }, defaultSets: null, defaultReps: 45 },
    { drill: { trackShots: true }, defaultSets: 1, defaultReps: 30 },
  ];

  assert.equal(getWorkoutCoverSummary(drills), "75 shots");
});

test("workout cover does not multiply set-based targets into a shot total", () => {
  const drills = [
    { drill: { trackShots: true }, defaultSets: 3, defaultReps: 10 },
    { drill: { trackShots: true }, defaultSets: null, defaultReps: 30 },
  ];

  assert.equal(getWorkoutCoverSummary(drills, 45), "45 min · 2 drills");
});

test("non-shooting covers use drill count and duration without inventing volume", () => {
  const drills = [
    { drill: { trackShots: false }, defaultSets: 3, defaultReps: 10 },
  ];

  assert.equal(getWorkoutCoverSummary(drills, 30), "30 min · 1 drill");
});
