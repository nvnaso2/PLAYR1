import assert from "node:assert/strict";
import test from "node:test";
import {
  CONFIDENCE_PILLARS,
  CONFIDENCE_QUESTIONS,
  FULL_QUESTIONNAIRE,
  SHOOTER_TYPES,
  SHOOTER_TYPE_QUESTIONS,
  WEEKLY_PULSE_QUESTIONS,
  getConfidenceBand,
  scoreFullAssessment,
  scoreWeeklyPulse,
  shootingConfidenceSubmissionSchema,
} from "../shared/shooting-confidence";

test("the source assessment includes the complete question and type catalog", () => {
  assert.equal(SHOOTER_TYPE_QUESTIONS.length, 60);
  assert.equal(CONFIDENCE_PILLARS.length, 5);
  assert.equal(CONFIDENCE_QUESTIONS.length, 20);
  assert.equal(FULL_QUESTIONNAIRE.length, 80);
  assert.equal(WEEKLY_PULSE_QUESTIONS.length, 10);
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

test("weekly pulse keeps its original ten questions and pillar calculations", () => {
  const allFirstSide = WEEKLY_PULSE_QUESTIONS.map((question) => question.sign === 1 ? 3 : -3);
  const positive = scoreWeeklyPulse(allFirstSide);
  assert.deepEqual(positive.pillars, [100, 100, 100, 100, 100]);
  assert.equal(positive.overall, 100);

  const allSecondSide = WEEKLY_PULSE_QUESTIONS.map((question) => question.sign === 1 ? -3 : 3);
  const negative = scoreWeeklyPulse(allSecondSide);
  assert.deepEqual(negative.pillars, [0, 0, 0, 0, 0]);
  assert.equal(negative.overall, 0);
  assert.throws(() => scoreWeeklyPulse([0]), /requires 10 answers/);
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

test("server submission validation requires exact answer counts and scale values", () => {
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "full_test",
    answers: Array(FULL_QUESTIONNAIRE.length).fill(0),
  }).success, true);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "weekly_pulse",
    answers: Array(WEEKLY_PULSE_QUESTIONS.length).fill(-3),
  }).success, true);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "full_test",
    answers: Array(FULL_QUESTIONNAIRE.length - 1).fill(0),
  }).success, false);
  assert.equal(shootingConfidenceSubmissionSchema.safeParse({
    kind: "weekly_pulse",
    answers: [...Array(WEEKLY_PULSE_QUESTIONS.length - 1).fill(0), 4],
  }).success, false);
});
