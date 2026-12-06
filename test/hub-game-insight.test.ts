import test from "node:test";
import assert from "node:assert/strict";
import { selectHubGameInsightQuiz } from "../client/src/lib/hub-game-insight";

test("Hub suggests the confidence quiz from a confidence-focused profile", () => {
  const quiz = selectHubGameInsightQuiz({
    primaryGoal: "Build confidence in games",
    skillRankings: { improveMost: "Shooting" },
  });

  assert.equal(quiz.id, "confidence-reality-check");
  assert.match(quiz.question, /confidence/i);
  assert.equal(quiz.answers.length, 2);
});

test("Hub suggests the footwork quiz from a separation-focused profile", () => {
  const quiz = selectHubGameInsightQuiz({
    primaryGoal: "Create more separation",
    skillRankings: { improveMost: "Shooting" },
  });

  assert.equal(quiz.id, "footwork-open-shots");
  assert.equal(quiz.answers[0].id, "on-ball");
});

test("Hub suggests game-speed shooting for a shooting focus and has a profile fallback", () => {
  assert.equal(
    selectHubGameInsightQuiz({ skillRankings: { improveMost: "Shooting" } }).id,
    "game-speed-shooting",
  );
  assert.equal(selectHubGameInsightQuiz({}).id, "shooting-mechanics");
});
