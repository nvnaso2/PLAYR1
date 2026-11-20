import assert from "node:assert/strict";
import test from "node:test";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  WORKOUT_FORMAT_OPTIONS,
  WORKOUT_SKILL_OPTIONS,
} from "../shared/workout-builder-taxonomy";
import { getConfirmedWorkoutBuilderDrills } from "../shared/workout-builder-catalog";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";

test("workout format tags are unique and skill-specific", () => {
  const values: string[] = WORKOUT_FORMAT_OPTIONS.map((option) => option.value);
  assert.equal(new Set(values).size, values.length);
  assert.ok(WORKOUT_SKILL_OPTIONS.some((option) => option.value === "passing"));
  assert.ok(values.includes("shooting-drills"));
  assert.ok(values.includes("ball-handling-drills"));
  assert.ok(!values.includes("drills"));
  assert.ok(!values.includes("on-the-move"));
  assert.ok(!values.includes("off-the-dribble"));
  assert.ok(!WORKOUT_FORMAT_OPTIONS.some((option) => /on the move|off the dribble/i.test(option.label)));
  assert.deepEqual(
    WORKOUT_FORMAT_OPTIONS
      .filter((option) => option.value.endsWith("-drills"))
      .map(({ value, skills }) => ({ value, skills })),
    [
      { value: "shooting-drills", skills: ["shooting"] },
      { value: "ball-handling-drills", skills: ["ball-handling"] },
    ],
  );
});

test("workout builder includes only confirmed catalog drills", () => {
  const [catalogId, anotherCatalogId] = [...DRILL_TAG_CATALOG_IDS];
  const result = getConfirmedWorkoutBuilderDrills([
    { id: catalogId, userId: null, isAiGenerated: false },
    { id: "uncatalogued-admin-drill", userId: null, isAiGenerated: false },
    { id: anotherCatalogId, userId: "player-1", isAiGenerated: false },
    { id: anotherCatalogId, userId: null, isAiGenerated: true },
  ]);

  assert.deepEqual(result.map((drill) => drill.id), [catalogId]);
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
