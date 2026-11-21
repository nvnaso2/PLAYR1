import test from "node:test";
import assert from "node:assert/strict";
import { mechanicalFoundationWorkouts } from "../server/mechanical-foundation-workouts";

test("course links Day 1's pull-up to a catalog drill", () => {
  assert.equal(mechanicalFoundationWorkouts[1][6].title, "1 Dribble Pull Up");
  assert.equal(mechanicalFoundationWorkouts[1][6].matchTitle, "1 Dribble Elbow Pull Ups");
});

test("Day 7 keeps three pound-dribble levels and removes the extra step", () => {
  const workout = mechanicalFoundationWorkouts[7];
  assert.equal(workout.length, 25);
  assert.deepEqual(workout.slice(0, 3).map((entry) => entry.variationLabel), [
    "Low · Both Hands",
    "Medium · Both Hands",
    "High · Both Hands",
  ]);
  assert.equal(workout.some((entry) => entry.title === "Slow Cross, Fast Tween"), false);
  assert.equal(workout.find((entry) => entry.title === "In & Out Crossover")?.matchTitle, "In & Out Crossover");
});

test("workout edits preserve requested drill merges and course-only cards", () => {
  assert.equal(mechanicalFoundationWorkouts[8].length, 11);
  assert.equal(mechanicalFoundationWorkouts[8][8].title, "Behind the Back Rhythm Shooting");
  assert.equal(mechanicalFoundationWorkouts[10].length, 12);
  assert.equal(mechanicalFoundationWorkouts[11].length, 6);
  assert.equal(mechanicalFoundationWorkouts[11][5].title, "17's w/ Free Throws");
  assert.equal(mechanicalFoundationWorkouts[13][8].entryType, "check");
  assert.equal(mechanicalFoundationWorkouts[14][5].entryType, "custom-shooting");
  assert.equal(mechanicalFoundationWorkouts[14][7].entryType, "check");
});

test("generic free-throw steps select the source-matched make variations", () => {
  const variations = Object.values(mechanicalFoundationWorkouts)
    .flat()
    .filter((entry) => entry.title === "Free Throws")
    .map((entry) => entry.variationIds?.[0]);
  assert.deepEqual(variations, ["makes-20", "makes-20", "makes-25", "makes-5", "makes-25", "makes-40", "makes-10"]);
});
