import assert from "node:assert/strict";
import test from "node:test";
import {
  COACH_P_TRAINING_REVIEW_INSTRUCTIONS,
  formatCoachPTrainingReviewHistory,
  groupRecentCoachPTrainingSessions,
} from "../server/coach-p-training-review";

const logs = [
  {
    id: "latest-shooting",
    workoutSessionId: "latest",
    drillId: "catch-shoot",
    duration: 12,
    shotsMade: 14,
    shotsAttempted: 20,
    shotLocation: "wings",
    completedAt: "2026-12-09T18:30:00.000Z",
    notes: "Started missing when I rushed.",
  },
  {
    id: "latest-free-throws",
    workoutSessionId: "latest",
    drillId: null,
    duration: 5,
    reps: 20,
    score: 7,
    completedAt: "2026-12-09T18:45:00.000Z",
  },
  {
    id: "previous-session",
    workoutSessionId: "previous",
    drillId: "catch-shoot",
    duration: 15,
    shotsMade: 10,
    shotsAttempted: 20,
    completedAt: "2026-12-07T18:00:00.000Z",
  },
  {
    id: "standalone-session",
    workoutSessionId: null,
    drillId: "handle",
    duration: 10,
    completedAt: "2026-12-06T18:00:00.000Z",
  },
] as any;

test("groups drill logs by session and keeps standalone logs separate", () => {
  const sessions = groupRecentCoachPTrainingSessions(logs, 3);
  assert.deepEqual(sessions.map((session) => session.map((log) => log.id)), [
    ["latest-shooting", "latest-free-throws"],
    ["previous-session"],
    ["standalone-session"],
  ]);
});

test("formats recent session totals, tracked values, and shooting comparison inputs", () => {
  const sessions = groupRecentCoachPTrainingSessions(logs, 2);
  const history = formatCoachPTrainingReviewHistory(
    sessions,
    new Map([["catch-shoot", "2 Foot Catch & Shoot 3's"], ["handle", "Handle Series"]]),
    [{ trainingLogId: "latest-shooting", metricId: "quality", value: "8.5" }],
    [{ id: "quality", name: "Rep quality" }],
  );

  assert.match(history, /SESSION 1 — MOST RECENT/);
  assert.match(history, /Logged duration total: 17 min/);
  assert.match(history, /shooting 14\/20 from wings/);
  assert.match(history, /Rep quality: 8\.5/);
  assert.match(history, /Started missing when I rushed/);
  assert.match(history, /SESSION 2/);
  assert.doesNotMatch(history, /standalone-session/);
});

test("reports an empty history and keeps the no-session fallback in the review brief", () => {
  assert.equal(formatCoachPTrainingReviewHistory([], new Map()), "No training sessions logged yet.");
  assert.match(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /If there is no logged session.*ask only this template/s);
  assert.match(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /Analyze the workout, not the player with a fixed scorecard/);
  assert.match(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /fundamentals are inconsistent/);
  assert.match(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /Game pressure is optional/);
  assert.match(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /Only give a full next-session plan if the player asks/);
  assert.doesNotMatch(COACH_P_TRAINING_REVIEW_INSTRUCTIONS, /Give a score out of 100|Include a pressure test/);
});
