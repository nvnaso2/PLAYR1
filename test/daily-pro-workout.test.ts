import assert from "node:assert/strict";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";
import {
  selectDailyProWorkout,
  type DailyProWorkoutDrill,
  type DailyProWorkoutProfile,
} from "../shared/daily-pro-workout";
import { getEstimatedDrillDurationSeconds } from "../shared/drill-duration";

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
  duration: 60,
  skillTags: [category],
  workoutTags: category === "shooting"
    ? ["form"]
    : category === "finishing"
      ? ["touch"]
      : category === "ball-handling"
        ? ["basics"]
        : ["touch"],
  presetRounds: null,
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

test("daily Pro workouts include all core skills and respect profile level", () => {
  const drills = [
    ...catalogIds.slice(0, 30).map((id, index) =>
      drill(
        id,
        index < 10 ? "shooting" : index < 20 ? "finishing" : "ball-handling",
      ),
    ),
    drill(catalogIds[30], "shooting", "advanced"),
    drill("private-shooting", "shooting", "intermediate", { userId: "player-1" }),
    drill("generated-shooting", "shooting", "intermediate", { isAiGenerated: true }),
  ];

  const workout = selectDailyProWorkout(drills, profile, "2026-10-04");
  assert.equal(workout.length, 30);
  assert.deepEqual(new Set(workout.map((item) => item.category)), new Set(["shooting", "finishing", "ball-handling"]));
  assert.ok(workout.every((item) => item.difficulty === "intermediate"));
  assert.ok(workout.every((item) => catalogIds.includes(item.id)));
  const ballHandlingSeconds = workout
    .filter((item) => item.category === "ball-handling")
    .reduce((total, item) => total + (getEstimatedDrillDurationSeconds(item) ?? 0), 0);
  assert.ok(ballHandlingSeconds >= 60);
});

test("daily Pro workout estimates each ball-handling drill as one minute", () => {
  const shortDrills = Array.from({ length: 9 }, (_, index) =>
    drill(
      catalogIds[index],
      index < 2 ? "shooting" : index < 4 ? "finishing" : "ball-handling",
      "intermediate",
      { duration: index < 4 ? 60 : 300, presetRounds: [{ metricValues: {} }, { metricValues: {} }] },
    ),
  );
  const workout = selectDailyProWorkout(shortDrills, profile, "2026-10-04");

  assert.equal(workout.length, 9);
  assert.equal(workout.reduce((total, item) => total + (getEstimatedDrillDurationSeconds(item) ?? 0), 0), 9 * 60);
  assert.deepEqual(new Set(workout.map((item) => item.category)), new Set(["shooting", "finishing", "ball-handling"]));
  assert.equal(workout.filter((item) => item.category === "ball-handling").length, 5);
});

test("beginner profiles use the nearest available catalog level when a core skill is missing", () => {
  const intermediateDrills = catalogIds.slice(0, 24).map((id, index) =>
    drill(
      id,
      index < 8 ? "shooting" : index < 16 ? "finishing" : "ball-handling",
      "intermediate",
    ),
  );
  const workout = selectDailyProWorkout(
    intermediateDrills,
    { ...profile, experienceYears: 1, currentSituation: "Middle school" },
    "2026-12-07",
  );

  assert.ok(workout.length > 0);
  assert.deepEqual(
    new Set(workout.map((item) => item.category)),
    new Set(["shooting", "finishing", "ball-handling"]),
  );
  assert.ok(workout.every((item) => item.difficulty === "intermediate"));
  const ballHandlingSeconds = workout
    .filter((item) => item.category === "ball-handling")
    .reduce((total, item) => total + (item.duration ?? 0) * Math.max(1, item.presetRounds?.length ?? 0), 0);
  assert.ok(ballHandlingSeconds >= 5 * 60);
});

test("Pro workouts target the exact saved profile session length", () => {
  const drills = catalogIds.slice(0, 60).map((id, index) =>
    drill(id, index < 20 ? "shooting" : index < 40 ? "finishing" : "ball-handling"),
  );
  const requestedMinutes = 37;
  const workout = selectDailyProWorkout(
    drills,
    { ...profile, sessionLengthMinutes: requestedMinutes },
    "2026-10-04",
  );
  const actualSeconds = workout.reduce(
    (total, item) => total + (item.duration ?? 0) * Math.max(1, item.presetRounds?.length ?? 0),
    0,
  );

  assert.equal(actualSeconds, requestedMinutes * 60);
});

test("daily Pro workouts enforce a 30-minute minimum for shorter profile preferences", () => {
  const drills = catalogIds.slice(0, 60).map((id, index) =>
    drill(id, index < 20 ? "shooting" : index < 40 ? "finishing" : "ball-handling"),
  );
  const workout = selectDailyProWorkout(
    drills,
    { ...profile, sessionLengthMinutes: 5 },
    "2026-10-04",
  );
  const actualSeconds = workout.reduce(
    (total, item) => total + (getEstimatedDrillDurationSeconds(item) ?? 0) * Math.max(1, item.presetRounds?.length ?? 0),
    0,
  );

  assert.equal(actualSeconds, 30 * 60);
});

test("daily Pro workouts stay stable for the day and rotate on a new day", () => {
  const drills = catalogIds.slice(0, 60).map((id, index) =>
    drill(id, index < 20 ? "shooting" : index < 40 ? "finishing" : "ball-handling"),
  );
  const firstDay = selectDailyProWorkout(drills, profile, "2026-10-04").map(({ id }) => id);
  const sameDay = selectDailyProWorkout(drills, profile, "2026-10-04").map(({ id }) => id);
  const nextDay = selectDailyProWorkout(drills, profile, "2026-10-05").map(({ id }) => id);

  assert.deepEqual(sameDay, firstDay);
  assert.notDeepEqual(nextDay, firstDay);
  assert.equal(firstDay.length, 30);
});

test("Coach P avoids single drills that would dominate a custom workout", () => {
  const drills = [
    ...catalogIds.slice(0, 36).map((id, index) =>
      drill(id, index < 12 ? "shooting" : index < 24 ? "finishing" : "ball-handling"),
    ),
    drill(catalogIds[36], "finishing", "intermediate", {
      title: "Finishing & Ball Handling",
      description: "A long finishing and ball-handling block.",
      duration: 900,
      skillTags: ["ball-handling", "finishing"],
      workoutTags: ["volume"],
      presetRounds: [{ metricValues: {} }, { metricValues: {} }],
    }),
  ];
  const coachProfile = {
    ...profile,
    sessionLengthMinutes: 45,
    positions: ["Point Guard"],
    skillRankings: { improveMost: "Finishing" },
  };
  const workout = selectDailyProWorkout(
    drills,
    { ...coachProfile, variationKey: "tryout-request", maxDrillShare: 1 / 3 },
    "2026-12-07",
  );

  assert.ok(workout.length > 0);
  assert.ok(workout.every((item) => item.title !== "Finishing & Ball Handling"));
  assert.ok(workout.some((item) => item.category === "finishing"));
});

test("Pro workout selections can vary for separate Coach P build requests", () => {
  const drills = catalogIds.slice(0, 60).map((id, index) =>
    drill(id, index < 20 ? "shooting" : index < 40 ? "finishing" : "ball-handling"),
  );
  const first = selectDailyProWorkout(
    drills,
    { ...profile, variationKey: "conversation-1:request-1" },
    "2026-10-04",
  ).map(({ id }) => id);
  const second = selectDailyProWorkout(
    drills,
    { ...profile, variationKey: "conversation-1:request-2" },
    "2026-10-04",
  ).map(({ id }) => id);

  assert.notDeepEqual(second, first);
  assert.equal(first.length, 30);
  assert.equal(second.length, 30);
});

test("daily Pro workouts reject invalid date keys instead of changing unexpectedly", () => {
  assert.throws(() => selectDailyProWorkout([], profile, "today"), /YYYY-MM-DD/);
});
