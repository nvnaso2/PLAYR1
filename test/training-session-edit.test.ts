import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTrainingSessionDurationUpdates,
  isTrainingLogOwnedByUser,
  isValidTrainingSessionDuration,
  resolveTrainingSessionEdit,
} from "../shared/training-session-edit";
import { calculateWeeklyTrainingGoalStreak } from "../shared/training-goal-streak";

const now = new Date("2026-08-15T16:00:00.000Z");
const validInput = {
  date: "2026-08-12",
  time: "18:30",
  duration: 45,
  timeZone: "America/Los_Angeles",
};

test("session edits resolve local date and start time into the selected time zone", () => {
  const result = resolveTrainingSessionEdit(validInput, now);
  assert.equal(result.success, true);
  if (!result.success) return;
  assert.equal(result.completedAt.toISOString(), "2026-08-13T01:30:00.000Z");
  assert.equal(result.duration, 45);
});

test("today is allowed but a date after today is rejected in the player's time zone", () => {
  const today = resolveTrainingSessionEdit({
    ...validInput,
    date: "2026-08-15",
    time: "23:59",
  }, now);
  assert.equal(today.success, true);

  const tomorrow = resolveTrainingSessionEdit({
    ...validInput,
    date: "2026-08-16",
  }, now);
  assert.deepEqual(tomorrow, {
    success: false,
    message: "Workout dates cannot be after today.",
  });
});

test("session duration accepts the 1 and 300 minute boundaries only", () => {
  assert.equal(resolveTrainingSessionEdit({ ...validInput, duration: 1 }, now).success, true);
  assert.equal(resolveTrainingSessionEdit({ ...validInput, duration: 300 }, now).success, true);
  assert.equal(resolveTrainingSessionEdit({ ...validInput, duration: 0 }, now).success, false);
  assert.equal(resolveTrainingSessionEdit({ ...validInput, duration: 301 }, now).success, false);
  assert.equal(resolveTrainingSessionEdit({ ...validInput, duration: 1.5 }, now).success, false);
  assert.equal(isValidTrainingSessionDuration(1), true);
  assert.equal(isValidTrainingSessionDuration(300), true);
  assert.equal(isValidTrainingSessionDuration(0), false);
  assert.equal(isValidTrainingSessionDuration(301), false);
  assert.equal(isValidTrainingSessionDuration("45"), false);
});

test("session edit ownership matches the authenticated player only", () => {
  assert.equal(isTrainingLogOwnedByUser({ userId: "player-a" }, "player-a"), true);
  assert.equal(isTrainingLogOwnedByUser({ userId: "player-b" }, "player-a"), false);
  assert.equal(isTrainingLogOwnedByUser(undefined, "player-a"), false);
});

test("duration edits keep all drill rows together and preserve one session total", () => {
  const updates = buildTrainingSessionDurationUpdates([
    { id: "second-drill", completedAt: "2026-08-12T18:31:00.000Z" },
    { id: "first-drill", completedAt: "2026-08-12T18:30:00.000Z" },
    { id: "third-drill", completedAt: "2026-08-12T18:32:00.000Z" },
  ], 45);

  assert.deepEqual(updates, [
    { id: "first-drill", duration: 45 },
    { id: "second-drill", duration: 0 },
    { id: "third-drill", duration: 0 },
  ]);
  assert.equal(updates.reduce((sum, update) => sum + update.duration, 0), 45);
});

test("moving a grouped session recalculates its history week without splitting its drills", () => {
  const original = resolveTrainingSessionEdit(validInput, now);
  const moved = resolveTrainingSessionEdit({
    ...validInput,
    date: "2026-08-08",
    time: "10:00",
  }, now);
  assert.equal(original.success, true);
  assert.equal(moved.success, true);
  if (!original.success || !moved.success) return;

  const originalHistory = calculateWeeklyTrainingGoalStreak([
    { completedAt: original.completedAt, workoutSessionId: "shared-session" },
    { completedAt: new Date(original.completedAt.getTime() + 60_000), workoutSessionId: "shared-session" },
  ], 1, now, validInput.timeZone);
  const movedHistory = calculateWeeklyTrainingGoalStreak([
    { completedAt: moved.completedAt, workoutSessionId: "shared-session" },
    { completedAt: new Date(moved.completedAt.getTime() + 60_000), workoutSessionId: "shared-session" },
  ], 1, now, validInput.timeZone);

  assert.equal(originalHistory.workoutsThisWeek, 1);
  assert.equal(movedHistory.workoutsThisWeek, 0);
  assert.equal(movedHistory.currentStreak, 1);
});
