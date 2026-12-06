import assert from "node:assert/strict";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";
import {
  allocateDailyProWorkoutMinutes,
  selectDailyProWorkout,
  type DailyProWorkoutDrill,
  type DailyProWorkoutProfile,
} from "../shared/daily-pro-workout";

const catalogIds = [...DRILL_TAG_CATALOG_IDS];

const drill = (
  id: string,
  category: DailyProWorkoutDrill["category"] = "shooting",
  difficulty: DailyProWorkoutDrill["difficulty"] = "intermediate",
  extra: Partial<DailyProWorkoutDrill> = {},
): DailyProWorkoutDrill => ({
  id,
  category,
  difficulty,
  isAiGenerated: false,
  userId: null,
  title: `${category} drill ${id}`,
  description: "Focused basketball repetitions.",
  duration: 8 * 60,
  skillTags: [category],
  workoutTags: category === "shooting" ? ["form"] : ["touch"],
  ...extra,
});

const profile: DailyProWorkoutProfile = {
  userId: "player-1",
  positions: ["PG"],
  currentSituation: "Varsity",
  experienceYears: 4,
  sessionLengthMinutes: 30,
  skillRankings: {
    best: "Passing",
    secondBest: "Ball Handling",
    worst: "Finishing",
    improveMost: "Shooting",
  },
};

test("daily Pro workouts follow the Pro catalog, profile focus, level, and duration", () => {
  const drills = [
    ...catalogIds.slice(0, 12).map((id) => drill(id)),
    drill(catalogIds[12], "finishing", "intermediate"),
    drill(catalogIds[13], "shooting", "advanced"),
    drill("private-shooting", "shooting", "intermediate", { userId: "player-1" }),
    drill("generated-shooting", "shooting", "intermediate", { isAiGenerated: true }),
  ];

  const workout = selectDailyProWorkout(drills, profile, "2026-10-04");
  assert.equal(workout.length, 4);
  assert.ok(workout.every((item) => item.category === "shooting" && item.difficulty === "intermediate"));
  assert.ok(workout.every((item) => catalogIds.includes(item.id)));
});

test("daily Pro workout durations match the requested session total", () => {
  const shortDrills = Array.from({ length: 6 }, (_, index) =>
    drill(catalogIds[index], "ball-handling", "intermediate", { duration: 60 }),
  );
  const durations = allocateDailyProWorkoutMinutes(shortDrills, 30);

  assert.deepEqual(durations, [5, 5, 5, 5, 5, 5]);
  assert.equal(durations.reduce((total, minutes) => total + minutes, 0), 30);
});

test("daily Pro workouts stay stable for the day and rotate on a new day", () => {
  const drills = catalogIds.slice(0, 16).map((id) => drill(id));
  const firstDay = selectDailyProWorkout(drills, profile, "2026-10-04").map(({ id }) => id);
  const sameDay = selectDailyProWorkout(drills, profile, "2026-10-04").map(({ id }) => id);
  const nextDay = selectDailyProWorkout(drills, profile, "2026-10-05").map(({ id }) => id);

  assert.deepEqual(sameDay, firstDay);
  assert.notDeepEqual(nextDay, firstDay);
});

test("daily Pro workouts reject invalid date keys instead of changing unexpectedly", () => {
  assert.throws(() => selectDailyProWorkout([], profile, "today"), /YYYY-MM-DD/);
});
