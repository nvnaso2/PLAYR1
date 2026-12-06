import assert from "node:assert/strict";
import test from "node:test";
import {
  COACH_P_QUESTION_BANK,
  getCoachPromptForVisit,
  getDailyCoachPrompt,
} from "../client/src/lib/coach-p-hub-prompts";

const FIRST_DAY = "2026-10-04";
const THIRTY_DAYS = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(`${FIRST_DAY}T12:00:00`);
  date.setDate(date.getDate() + index);
  return date.toISOString().slice(0, 10);
});

test("Coach P uses one shared bank of 30 distinct general questions", () => {
  assert.equal(COACH_P_QUESTION_BANK.length, 30);
  assert.equal(new Set(COACH_P_QUESTION_BANK).size, 30);
});

test("Coach P page advances one shared-bank question on each visit", () => {
  const questions = Array.from({ length: 30 }, (_, visit) => getCoachPromptForVisit(visit));

  assert.deepEqual(questions, [...COACH_P_QUESTION_BANK]);
  assert.equal(getCoachPromptForVisit(30), questions[0]);
  assert.throws(() => getCoachPromptForVisit(-1), /non-negative whole-number/);
  assert.throws(() => getCoachPromptForVisit(1.5), /non-negative whole-number/);
});

test("Hub chooses one shared-bank question per local day", () => {
  const questions = THIRTY_DAYS.map((dateKey) => getDailyCoachPrompt(dateKey));

  assert.equal(getDailyCoachPrompt(THIRTY_DAYS[0]), questions[0]);
  assert.deepEqual(questions, [...COACH_P_QUESTION_BANK]);
  assert.equal(getDailyCoachPrompt("2026-11-03"), questions[0]);
});

test("invalid Hub date keys fail explicitly", () => {
  assert.throws(() => getDailyCoachPrompt("not-a-day"), /valid YYYY-MM-DD/);
});
