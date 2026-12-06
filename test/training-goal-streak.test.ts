import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateWeeklyTrainingGoalStreak,
  getWeeklyTrainingTarget,
} from "../shared/training-goal-streak";

test("weekly goal target follows the saved training plan", () => {
  assert.equal(getWeeklyTrainingTarget({ trainingDaysPerUnit: 3, trainingPeriodUnit: "week" }), 3);
  assert.equal(getWeeklyTrainingTarget({ trainingDaysPerUnit: 8, trainingPeriodUnit: "month" }), 2);
  assert.equal(getWeeklyTrainingTarget({ trainingDaysPerUnit: 0, trainingPeriodUnit: "week" }), 1);
});

test("weekly streak counts unique training sessions and includes a completed current week", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    "2026-11-17T12:00:00.000Z",
    "2026-11-17T15:00:00.000Z",
    "2026-11-20T12:00:00.000Z",
    "2026-11-24T12:00:00.000Z",
    "2026-11-27T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
    "2026-12-04T12:00:00.000Z",
  ], 2, new Date("2026-12-06T12:00:00.000Z"), "UTC");

  assert.equal(result.currentStreak, 3);
  assert.equal(result.longestStreak, 3);
  assert.equal(result.workoutsThisWeek, 2);
  assert.equal(result.goalMetThisWeek, true);
});

test("multiple drill logs from one workout count once, but separate workouts count separately", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    { completedAt: "2026-12-01T12:00:00.000Z", workoutSessionId: "workout-a" },
    { completedAt: "2026-12-01T12:01:00.000Z", workoutSessionId: "workout-a" },
    { completedAt: "2026-12-01T18:00:00.000Z", workoutSessionId: "workout-b" },
  ], 2, new Date("2026-12-02T12:00:00.000Z"), "UTC");

  assert.equal(result.workoutsThisWeek, 2);
  assert.equal(result.goalMetThisWeek, true);
  assert.equal(result.currentStreak, 1);
});

test("an unfinished current week preserves a streak but a missed prior week breaks it", () => {
  const continuing = calculateWeeklyTrainingGoalStreak([
    "2026-11-24T12:00:00.000Z",
    "2026-11-27T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
  ], 2, new Date("2026-12-02T12:00:00.000Z"), "UTC");
  assert.equal(continuing.currentStreak, 1);
  assert.equal(continuing.goalMetThisWeek, false);

  const broken = calculateWeeklyTrainingGoalStreak([
    "2026-11-24T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
    "2026-12-02T12:00:00.000Z",
  ], 2, new Date("2026-12-02T12:00:00.000Z"), "UTC");
  assert.equal(broken.currentStreak, 1);
});

test("weeks are grouped in the player's local timezone", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    "2026-12-01T07:30:00.000Z",
    "2026-12-07T07:30:00.000Z",
  ], 1, new Date("2026-12-07T07:45:00.000Z"), "America/Los_Angeles");

  assert.equal(result.workoutsThisWeek, 2);
  assert.equal(result.currentStreak, 1);
});
