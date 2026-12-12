import assert from "node:assert/strict";
import test from "node:test";
import { FREE_PRO_FEATURE_MATRIX } from "@shared/free-pro-feature-matrix";

test("the offer contains exactly the specified Free vs Pro comparison", () => {
  assert.deepEqual(FREE_PRO_FEATURE_MATRIX, [
    { id: "drill-library", feature: "Drill Library", free: true, pro: true },
    { id: "track-workouts-stats", feature: "Track Workouts & Game Stats", free: true, pro: true },
    { id: "game-insight-quizzes", feature: "Game Insight Quizzes", free: true, pro: true },
    { id: "workout-library", feature: "Workout Library", free: "3", pro: "Unlimited" },
    { id: "coach-p", feature: "Coach P Messages", free: "3", pro: "Unlimited" },
    { id: "saved-workouts", feature: "Saved Workouts", free: "3", pro: "Unlimited" },
    { id: "workout-builder", feature: "Workout Builder", free: "Basic", pro: "Pro" },
    { id: "courses", feature: "Courses", free: false, pro: true },
  ]);
});
