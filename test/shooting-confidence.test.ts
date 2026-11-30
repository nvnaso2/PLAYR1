import assert from "node:assert/strict";
import test from "node:test";
import {
  CONFIDENCE_PILLARS,
  CONFIDENCE_QUESTIONS,
  FULL_QUESTIONNAIRE,
  SHOOTING_CONFIDENCE_CHECKPOINT_DAYS,
  SHOOTER_TYPES,
  SHOOTER_TYPE_QUESTIONS,
  getShootingConfidenceCohortDayNumber,
  getShootingConfidenceCheckpointDay,
  getConfidenceBand,
  scoreFullAssessment,
  shootingConfidenceSubmissionSchema,
} from "../shared/shooting-confidence";

test("the source assessment includes the complete question and type catalog", () => {
  assert.equal(SHOOTER_TYPE_QUESTIONS.length, 60);
  assert.equal(CONFIDENCE_PILLARS.length, 5);
  assert.equal(CONFIDENCE_QUESTIONS.length, 20);
  assert.equal(FULL_QUESTIONNAIRE.length, 80);
  assert.equal(Object.keys(SHOOTER_TYPES).length, 16);
});

test("full assessment uses the original signed scale and first-letter tie rule", () => {
  const neutral = scoreFullAssessment(Array(FULL_QUESTIONNAIRE.length).fill(0));
  assert.deepEqual(neutral.dimensionPercentages, [51, 51, 51, 51, 51]);
  assert.equal(neutral.typeCode, "IFGS-C");
  assert.deepEqual(neutral.pillars, [50, 50, 50, 50, 50]);
  assert.equal(neutral.overall, 50);

  const allFirstSide = FULL_QUESTIONNAIRE.map((question) => question.sign === 1 ? 3 : -3);
  const firstResult = scoreFullAssessment(allFirstSide);
  assert.deepEqual(firstResult.dimensionPercentages, [100, 100, 100, 100, 100]);
  assert.equal(firstResult.typeCode, "IFGS-C");
  assert.deepEqual(firstResult.pillars, [100, 100, 100, 100, 100]);
  assert.equal(firstResult.overall, 100);

  const allSecondSide = FULL_QUESTIONNAIRE.map((question) => question.sign === 1 ? -3 : 3);
  const secondResult = scoreFullAssessment(allSecondSide);
  assert.deepEqual(secondResult.dimensionPercentages, [0, 0, 0, 0, 0]);
  assert.equal(secondResult.typeCode, "EMRP-H");
  assert.deepEqual(secondResult.pillars, [0, 0, 0, 0, 0]);
  assert.equal(secondResult.overall, 0);
});

test("confidence bands use the supplied thresholds", () => {
  assert.equal(getConfidenceBand(90).name, "Unshakable");
  assert.equal(getConfidenceBand(89).name, "Strong");
  assert.equal(getConfidenceBand(75).name, "Strong");
  assert.equal(getConfidenceBand(74).name, "Solid");
  assert.equal(getConfidenceBand(60).name, "Solid");
  assert.equal(getConfidenceBand(59).name, "Building");
  assert.equal(getConfidenceBand(40).name, "Building");
  assert.equal(getConfidenceBand(39).name, "Fragile");
});

test("confidence tests are available only on cohort Days 1, 28, and 56", () => {
  const start = new Date("2026-06-01T12:00:00.000Z");
  assert.deepEqual(SHOOTING_CONFIDENCE_CHECKPOINT_DAYS, [1, 28, 56]);
  assert.equal(getShootingConfidenceCohortDayNumber(start, start), 1);
  assert.equal(getShootingConfidenceCheckpointDay(start, start), 1);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() + 23 * 60 * 60 * 1000)), 1);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() + 24 * 60 * 60 * 1000)), null);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() + 27 * 86_400_000)), 28);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() + 55 * 86_400_000)), 56);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() + 56 * 86_400_000)), null);
  assert.equal(getShootingConfidenceCheckpointDay(start, new Date(start.getTime() - 1)), null);
});

test("server submission validation only accepts the full confidence test", () => {
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "full_test",
    answers: Array(FULL_QUESTIONNAIRE.length).fill(0),
  }).success, true);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "weekly_pulse",
    answers: Array(10).fill(-3),
  }).success, false);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "full_test",
    answers: Array(FULL_QUESTIONNAIRE.length - 1).fill(0),
  }).success, false);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "weekly_pulse",
    answers: [...Array(9).fill(0), 4],
  }).success, false);
});
