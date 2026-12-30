import assert from "node:assert/strict";
import test from "node:test";
import {
  getWorkoutFormatTags,
  getWorkoutSkillTags,
  matchesWorkoutBuilderDrillTags,
  orderWorkoutDrillEntries,
  orderWorkoutBuilderDrillGroups,
  WORKOUT_BUILDER_FORMATS_BY_SKILL,
  WORKOUT_BUILDER_SKILL_OPTIONS,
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

test("Pro workout builder exposes only the requested skills and formats", () => {
  assert.deepEqual(
    WORKOUT_BUILDER_SKILL_OPTIONS.map(({ value }) => value),
    ["shooting", "finishing", "ball-handling"],
  );
  assert.deepEqual(
    WORKOUT_BUILDER_SKILL_OPTIONS.map(({ label }) => label),
    ["Shooting", "Finishing", "Ball Handling"],
  );
  assert.deepEqual(
    Object.fromEntries(Object.entries(WORKOUT_BUILDER_FORMATS_BY_SKILL).map(([skill, formats]) => [
      skill,
      formats.map(({ value, label }) => [value, label]),
    ])),
    {
      shooting: [
        ["form", "Form"],
        ["balance", "Balance"],
        ["shooting-drills", "Drills"],
        ["volume", "Volume"],
        ["live", "Live"],
        ["competitions", "Competitions"],
        ["conditioning", "Conditioning"],
      ],
      finishing: [
        ["touch", "Touch"],
        ["live", "Live"],
        ["volume", "Volume"],
        ["floaters", "Floaters"],
      ],
      "ball-handling": [
        ["basics", "Basics"],
        ["combo-moves", "Combo Moves"],
        ["ball-handling-drills", "Drills"],
        ["tennis-ball", "Tennis Ball"],
        ["two-ball", "2 Ball"],
        ["moving", "Moving"],
      ],
    },
  );
});

test("generated builder drills group skills in Shooting, Finishing, Ball Handling order", () => {
  assert.deepEqual(
    orderWorkoutBuilderDrillGroups({
      "ball-handling": ["Ball Handling drill"],
      finishing: ["Finishing drill"],
      shooting: ["Shooting drill"],
    }),
    ["Shooting drill", "Finishing drill", "Ball Handling drill"],
  );
});

test("workout drill entries sort Shooting, Finishing, Ball Handling before other skills", () => {
  const entries = [
    { sortOrder: 0, drill: { category: "ball-handling", title: "Handle work" } },
    { sortOrder: 1, drill: { category: "finishing", title: "Finish at rim" } },
    { sortOrder: 2, drill: { category: "shooting", title: "Form shooting" } },
    { sortOrder: 3, drill: { category: "defense", title: "Closeout footwork" } },
  ];

  assert.deepEqual(
    orderWorkoutDrillEntries(entries).map(({ drill }) => drill.title),
    ["Form shooting", "Finish at rim", "Handle work", "Closeout footwork"],
  );
});

test("builder generation requires both the selected skill and a selected format", () => {
  const drills = [
    {
      id: "form-shot",
      category: "shooting",
      title: "Form Shot",
      skillTags: ["shooting"],
      workoutTags: ["form"],
    },
    {
      id: "competition-shot",
      category: "shooting",
      title: "Competition Shot",
      skillTags: ["shooting"],
      workoutTags: ["competitions"],
    },
    {
      id: "finishing-form",
      category: "finishing",
      title: "Finishing Form",
      skillTags: ["finishing"],
      workoutTags: ["form"],
    },
  ];

  assert.deepEqual(
    drills
      .filter((drill) => matchesWorkoutBuilderDrillTags(drill, "shooting", ["form"]))
      .map((drill) => drill.id),
    ["form-shot"],
  );
});

test("workout builder includes only confirmed catalog drills", () => {
  const [catalogId, anotherCatalogId] = [...DRILL_TAG_CATALOG_IDS];
  const result = getConfirmedWorkoutBuilderDrills([
    { id: catalogId, userId: null, isAiGenerated: false },
    { id: "new-admin-catalog-drill", userId: null, isAiGenerated: false, isCatalog: true },
    { id: "uncatalogued-admin-drill", userId: null, isAiGenerated: false },
    { id: "player-drill-marked-catalog", userId: "player-1", isAiGenerated: false, isCatalog: true },
    { id: anotherCatalogId, userId: "player-1", isAiGenerated: false },
    { id: anotherCatalogId, userId: null, isAiGenerated: true },
  ]);

  assert.deepEqual(result.map((drill) => drill.id), [catalogId, "new-admin-catalog-drill"]);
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
