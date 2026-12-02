import assert from "node:assert/strict";
import test from "node:test";
import { getWorkoutCoverDrills } from "../client/src/lib/workout-cover-content";

test("workout covers show only the first three drills in workout order", () => {
  assert.deepEqual(
    getWorkoutCoverDrills(["first", "second", "third", "fourth", "fifth"]),
    ["first", "second", "third"],
  );
});

test("short workouts keep every drill on the cover", () => {
  assert.deepEqual(getWorkoutCoverDrills(["first", "second"]), ["first", "second"]);
});
