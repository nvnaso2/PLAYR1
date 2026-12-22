import assert from "node:assert/strict";
import test from "node:test";
import {
  getCurrentLocalWeekBounds,
  getHubWeeklyGoalReminder,
  getLocalWeekKey,
  getPreviousLocalWeekBounds,
  getTrainingInactivityPeriodKey,
  getTrainingInactivityThresholdMs,
  isLocalMondayNoon,
  isLocalNoon,
  isLocalSundayNoon,
  isTrainingInactive,
} from "@shared/notification-scheduling";
import { calculateWeeklyTrainingGoalStreak } from "@shared/training-goal-streak";
import {
  getCustomWorkoutRequestPushCategory,
  getSupportMessagePushCategory,
} from "../server/notification-routing";

test("weekly summaries use Monday at noon in each player's time zone", () => {
  const losAngelesMondayNoon = new Date("2026-12-14T20:30:00.000Z");
  assert.equal(isLocalMondayNoon(losAngelesMondayNoon, "America/Los_Angeles"), true);
  assert.equal(isLocalMondayNoon(losAngelesMondayNoon, "America/New_York"), false);
  assert.equal(isLocalNoon(losAngelesMondayNoon, "America/Los_Angeles"), true);
  assert.equal(isLocalMondayNoon(new Date("2026-12-14T21:00:00.000Z"), "America/Los_Angeles"), false);
});

test("weekly report windows follow local Mondays across daylight-saving changes", () => {
  const springForward = getPreviousLocalWeekBounds(
    new Date("2026-03-09T16:30:00.000Z"),
    "America/New_York",
  );
  assert.equal(springForward.periodKey, "2026-03-09");
  assert.equal(springForward.start.toISOString(), "2026-03-02T05:00:00.000Z");
  assert.equal(springForward.end.toISOString(), "2026-03-09T04:00:00.000Z");
  assert.equal((springForward.end.getTime() - springForward.start.getTime()) / 3_600_000, 167);

  const fallBack = getPreviousLocalWeekBounds(
    new Date("2026-11-02T17:30:00.000Z"),
    "America/New_York",
  );
  assert.equal(fallBack.periodKey, "2026-11-02");
  assert.equal(fallBack.start.toISOString(), "2026-10-26T04:00:00.000Z");
  assert.equal(fallBack.end.toISOString(), "2026-11-02T05:00:00.000Z");
  assert.equal((fallBack.end.getTime() - fallBack.start.getTime()) / 3_600_000, 169);
});

test("Hub streak reminders run on Sunday and only while the weekly goal is incomplete", () => {
  const sundayNoon = new Date("2026-03-08T16:00:00.000Z");
  assert.equal(isLocalSundayNoon(sundayNoon, "America/New_York"), true);
  assert.equal(isLocalSundayNoon(sundayNoon, "UTC"), false);
  assert.equal(getLocalWeekKey(sundayNoon, "America/New_York"), "2026-03-02");
  const goal = calculateWeeklyTrainingGoalStreak([
    { completedAt: new Date("2026-03-03T18:00:00.000Z"), workoutSessionId: "session-1" },
    { completedAt: new Date("2026-03-05T18:00:00.000Z"), workoutSessionId: "session-2" },
  ], 3, sundayNoon, "America/New_York");
  assert.equal(goal.workoutsThisWeek, 2);
  assert.equal(goal.goalMetThisWeek, false);
  assert.deepEqual(getHubWeeklyGoalReminder(goal.weeklyTarget, goal.workoutsThisWeek), {
    title: "Finish this week's training goal",
    body: "2/3 workouts completed this week. 1 more workout to meet your weekly goal and keep your streak going.",
  });
  assert.equal(getHubWeeklyGoalReminder(goal.weeklyTarget, goal.weeklyTarget), null);
  assert.equal(getCurrentLocalWeekBounds(sundayNoon, "America/New_York").periodKey, "2026-03-02");
});

test("training inactivity reminders start after 48 hours and key off the last workout", () => {
  const lastWorkout = new Date("2026-12-10T12:00:00.000Z");
  assert.equal(getTrainingInactivityThresholdMs(), 48 * 60 * 60 * 1000);
  assert.equal(isTrainingInactive(new Date("2026-12-12T11:59:59.999Z"), lastWorkout), false);
  assert.equal(isTrainingInactive(new Date("2026-12-12T12:00:00.000Z"), lastWorkout), true);
  assert.equal(isTrainingInactive(new Date("2026-12-12T12:00:00.000Z"), null), false);
  assert.equal(
    getTrainingInactivityPeriodKey(lastWorkout),
    "inactive-since:2026-12-10T12:00:00.000Z",
  );
});

test("general support and workout requests do not create admin pushes", () => {
  assert.equal(getSupportMessagePushCategory(false), null);
  assert.equal(getSupportMessagePushCategory(true), "adminCohortMessages");
  assert.equal(getCustomWorkoutRequestPushCategory("general"), null);
  assert.equal(getCustomWorkoutRequestPushCategory("shooting-cohort"), "adminCustomWorkouts");
});
