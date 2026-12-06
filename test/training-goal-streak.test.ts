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

test("workouts add to the streak immediately after each qualifying week", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    "2026-11-17T12:00:00.000Z",
    "2026-11-17T15:00:00.000Z",
    "2026-11-20T12:00:00.000Z",
    "2026-11-24T12:00:00.000Z",
    "2026-11-27T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
    "2026-12-04T12:00:00.000Z",
  ], 2, new Date("2026-12-06T12:00:00.000Z"), "UTC");

  assert.equal(result.currentStreak, 6);
  assert.equal(result.longestStreak, 6);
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
  assert.equal(result.currentStreak, 2);
  assert.equal(result.longestStreak, 2);
});

test("current streak cannot be lower than this week's workout progress", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    { completedAt: "2026-12-01T12:00:00.000Z", workoutSessionId: "week-workout-a" },
    { completedAt: "2026-12-02T12:00:00.000Z", workoutSessionId: "week-workout-b" },
  ], 3, new Date("2026-12-03T12:00:00.000Z"), "UTC");

  assert.equal(result.workoutsThisWeek, 2);
  assert.equal(result.currentStreak, 2);
  assert.equal(result.goalMetThisWeek, false);
});

test("an unfinished current week preserves a streak but a missed prior week breaks it", () => {
  const continuing = calculateWeeklyTrainingGoalStreak([
    "2026-11-24T12:00:00.000Z",
    "2026-11-27T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
  ], 2, new Date("2026-12-02T12:00:00.000Z"), "UTC");
  assert.equal(continuing.currentStreak, 3);
  assert.equal(continuing.goalMetThisWeek, false);

  const broken = calculateWeeklyTrainingGoalStreak([
    "2026-11-24T12:00:00.000Z",
    "2026-12-01T12:00:00.000Z",
    "2026-12-02T12:00:00.000Z",
  ], 2, new Date("2026-12-02T12:00:00.000Z"), "UTC");
  assert.equal(broken.currentStreak, 2);
});

test("a missed week resets the carried streak before new workouts begin", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    "2026-11-24T12:00:00.000Z",
  ], 2, new Date("2026-12-07T12:00:00.000Z"), "UTC");

  assert.equal(result.workoutsThisWeek, 0);
  assert.equal(result.currentStreak, 0);
});

test("weeks are grouped in the player's local timezone", () => {
  const result = calculateWeeklyTrainingGoalStreak([
    "2026-12-01T07:30:00.000Z",
    "2026-12-07T07:30:00.000Z",
  ], 1, new Date("2026-12-07T07:45:00.000Z"), "America/Los_Angeles");

  assert.equal(result.workoutsThisWeek, 2);
  assert.equal(result.currentStreak, 2);
});
