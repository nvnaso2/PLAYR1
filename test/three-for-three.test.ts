import assert from "node:assert/strict";
import test from "node:test";
import {
  addThreeForThreeCompletion,
  applyThreeForThreeReward,
  canStartThreeForThree,
  createThreeForThreeState,
  getThreeForThreeCompletedCount,
  getThreeForThreeReminderDay,
  isThreeForThreeFinished,
  isThreeForThreePromotionActive,
} from "../shared/three-for-three";

const startAt = new Date("2026-06-01T12:00:00.000Z");

test("only new welcome flows and unfinished legacy journeys can start the challenge", () => {
  assert.equal(canStartThreeForThree("welcome", false), true);
  assert.equal(canStartThreeForThree("journey", false), true);
  assert.equal(canStartThreeForThree("complete", false), false);
  assert.equal(canStartThreeForThree(undefined, false), false);
  assert.equal(canStartThreeForThree("journey", true), false);
});

test("challenge accepts completions in any order and records the selected logging mode once", () => {
  let state = createThreeForThreeState(startAt);
  state = addThreeForThreeCompletion(state, "personalized", "complete", new Date("2026-06-02T09:00:00.000Z"));
  state = addThreeForThreeCompletion(state, "baseline", "track", new Date("2026-06-03T09:00:00.000Z"));
  state = addThreeForThreeCompletion(state, "builder", "track", new Date("2026-06-04T09:00:00.000Z"));
  const duplicate = addThreeForThreeCompletion(state, "builder", "complete", new Date("2026-06-04T10:00:00.000Z"));

  assert.equal(getThreeForThreeCompletedCount(state), 3);
  assert.equal(state.completions.builder?.loggingMode, "track");
  assert.equal(duplicate.completions.builder?.loggingMode, "track");
  assert.equal(isThreeForThreeFinished(state, new Date("2026-06-04T10:00:00.000Z")), true);
});

test("late and expired workouts do not earn completion credit", () => {
  const state = createThreeForThreeState(startAt);
  const late = addThreeForThreeCompletion(state, "baseline", "track", new Date("2026-06-08T12:00:00.000Z"));

  assert.equal(getThreeForThreeCompletedCount(late), 0);
  assert.equal(isThreeForThreeFinished(state, new Date("2026-06-08T12:00:00.000Z")), true);
});

test("claiming a completed challenge grants one week, even after the challenge window ends", () => {
  let state = createThreeForThreeState(startAt);
  for (const workout of ["baseline", "builder", "personalized"] as const) {
    state = addThreeForThreeCompletion(state, workout, "track", new Date("2026-06-04T12:00:00.000Z"));
  }
  const rewardTime = new Date("2026-06-09T12:00:00.000Z");
  const earned = applyThreeForThreeReward(state, false, rewardTime);
  const alreadyProcessed = applyThreeForThreeReward(earned.state, false, rewardTime);
  const existingPro = applyThreeForThreeReward(state, true, rewardTime);

  assert.equal(earned.promotionExpiresAt?.toISOString(), "2026-06-16T12:00:00.000Z");
  assert.equal(earned.state.rewardType, "promotion");
  assert.equal(earned.state.rewardGrantedAt, rewardTime.toISOString());
  assert.equal(earned.state.rewardCelebrationShownAt, rewardTime.toISOString());
  assert.equal(alreadyProcessed.promotionExpiresAt, null);
  assert.equal(alreadyProcessed.state.rewardGrantedAt, earned.state.rewardGrantedAt);
  assert.equal(existingPro.promotionExpiresAt, null);
  assert.equal(existingPro.state.rewardType, "existing-pro");
});

test("claiming an incomplete challenge never grants Pro", () => {
  const state = createThreeForThreeState(startAt);
  state.completions.baseline = { completedAt: "2026-06-02T12:00:00.000Z", loggingMode: "track" };

  const result = applyThreeForThreeReward(state, false, new Date("2026-06-09T12:00:00.000Z"));

  assert.equal(result.state, state);
  assert.equal(result.promotionExpiresAt, null);
});

test("promotion entitlement expires exactly at its server timestamp", () => {
  const expiresAt = new Date("2026-06-11T12:00:00.000Z");

  assert.equal(isThreeForThreePromotionActive(expiresAt, new Date("2026-06-11T11:59:59.999Z")), true);
  assert.equal(isThreeForThreePromotionActive(expiresAt, expiresAt), false);
});

test("unfinished players receive only the Day 2 and Day 5 reminder windows", () => {
  const state = createThreeForThreeState(startAt);
  const atDayTwo = new Date("2026-06-02T12:00:00.000Z");
  const atDayFive = new Date("2026-06-05T12:00:00.000Z");
  const outsideWindow = new Date("2026-06-03T12:00:00.000Z");

  assert.equal(getThreeForThreeReminderDay(state, atDayTwo, "UTC"), 2);
  assert.equal(getThreeForThreeReminderDay(state, atDayFive, "UTC"), 5);
  assert.equal(getThreeForThreeReminderDay(state, outsideWindow, "UTC"), null);
  const complete = { ...state, completions: {
    baseline: { completedAt: atDayTwo.toISOString(), loggingMode: "track" as const },
    builder: { completedAt: atDayTwo.toISOString(), loggingMode: "track" as const },
    personalized: { completedAt: atDayTwo.toISOString(), loggingMode: "complete" as const },
  } };
  assert.equal(getThreeForThreeReminderDay(complete, atDayFive, "UTC"), null);
});
