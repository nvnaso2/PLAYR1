import assert from "node:assert/strict";
import test from "node:test";
import { FREE_PRO_FEATURE_MATRIX, getFreeProFeatureMatrix } from "@shared/free-pro-feature-matrix";

test("the offer contains exactly the specified Free vs Pro comparison", () => {
  assert.deepEqual(FREE_PRO_FEATURE_MATRIX, [
    { id: "drill-library", feature: "Drill Library", free: true, pro: true },
    { id: "track-workouts-stats", feature: "Track Workouts & Game Stats", free: true, pro: true },
    { id: "game-insight-quizzes", feature: "Game Insight Quizzes", free: true, pro: true },
    { id: "workout-library", feature: "Workout Library", free: "Core 4", pro: "Unlimited" },
    { id: "coach-p", feature: "Coach P Messages", free: "3", pro: "Unlimited" },
    { id: "saved-workouts", feature: "Saved Workouts", free: "3", pro: "Unlimited" },
    { id: "workout-builder", feature: "Workout Builder", free: "Basic", pro: "Pro" },
  ]);
});

test("Pro messaging highlights available features without promising courses today", () => {
  const features = FREE_PRO_FEATURE_MATRIX.map((row) => row.feature);
  assert.ok(features.includes("Drill Library"));
  assert.equal(FREE_PRO_FEATURE_MATRIX.find((row) => row.id === "workout-library")?.pro, "Unlimited");
  assert.equal(FREE_PRO_FEATURE_MATRIX.find((row) => row.id === "coach-p")?.pro, "Unlimited");
  assert.equal(features.some((feature) => /course/i.test(feature)), false);
});

test("full course access appears in Pro features only after courses launch", () => {
  assert.equal(getFreeProFeatureMatrix(false).some((row) => row.id === "full-courses"), false);
  assert.deepEqual(getFreeProFeatureMatrix(true).at(-1), {
    id: "full-courses",
    feature: "Full Course Access",
    free: false,
    pro: true,
  });
});
