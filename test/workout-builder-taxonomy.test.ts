import assert from "node:assert/strict";
import test from "node:test";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  WORKOUT_FORMAT_OPTIONS,
} from "../shared/workout-builder-taxonomy";

test("workout format tags are unique and skill-specific", () => {
  const values: string[] = WORKOUT_FORMAT_OPTIONS.map((option) => option.value);
  assert.equal(new Set(values).size, values.length);
  assert.ok(values.includes("shooting-drills"));
  assert.ok(values.includes("ball-handling-drills"));
  assert.ok(!values.includes("drills"));
  assert.ok(!values.includes("on-the-move"));
  assert.ok(!values.includes("off-the-dribble"));
});

test("passing drills use the Passing skill rather than Rebounding", () => {
  assert.deepEqual(
    getWorkoutSkillTags({
      category: "passing",
      title: "Bounce Pass Cone Drill",
      skillTags: ["passing"],
    }),
    ["passing"],
  );
});

test("separate drill-format tags remain filterable", () => {
  assert.deepEqual(
    getWorkoutFormatTags({
      category: "shooting",
      title: "Shooting Drill",
      workoutTags: ["shooting-drills"],
    }),
    ["shooting-drills"],
  );
  assert.deepEqual(
    getWorkoutFormatTags({
      category: "ball-handling",
      title: "Ball Handling Drill",
      workoutTags: ["ball-handling-drills"],
    }),
    ["ball-handling-drills"],
  );
});
