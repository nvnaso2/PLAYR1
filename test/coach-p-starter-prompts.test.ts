import assert from "node:assert/strict";
import test from "node:test";
import { getDailyStarterPrompts, STARTER_PROMPTS } from "../client/src/lib/coach-p-starter-prompts";

const FIVE_DAYS = [
  "2026-10-04",
  "2026-10-05",
  "2026-10-06",
  "2026-10-07",
  "2026-10-08",
];

test("Coach P shows two adjacent starter prompts and changes the pair daily", () => {
  const dailyPairs = FIVE_DAYS.map((dateKey) => getDailyStarterPrompts(dateKey));

  assert.equal(STARTER_PROMPTS.length, 5);
  assert.equal(dailyPairs.every((pair) => pair.length === 2), true);
  assert.equal(new Set(dailyPairs.map((pair) => pair[1].label)).size, 4);
  assert.deepEqual(getDailyStarterPrompts(FIVE_DAYS[0]), dailyPairs[0]);
  for (const pair of dailyPairs) {
    assert.equal(pair[0].label, "Build my next workout");
    assert.equal(pair[0].workoutBuilder, true);
    assert.equal(pair[1].workoutBuilder, undefined);
    assert.notEqual(pair[0].label, pair[1].label);
  }
});

test("starter prompt rotation rejects invalid date keys", () => {
  assert.throws(() => getDailyStarterPrompts("not-a-day"), /valid YYYY-MM-DD/);
});

test("playing-time starter uses the requested wording without changing its routing", () => {
  const prompt = STARTER_PROMPTS.find((starter) => starter.label === "Help Me Get More Playing Time");

  assert.ok(prompt);
  assert.equal(prompt.prompt, "Help Me Get More Playing Time");
  assert.equal(prompt.workoutBuilder, undefined);
});
