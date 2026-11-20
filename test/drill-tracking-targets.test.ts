import assert from "node:assert/strict";
import test from "node:test";
import {
  applyWorkoutPlannedTarget,
  getPlannedMetricTarget,
  isDribbleMetric,
  separateDribbleTargetValues,
} from "../client/src/lib/drill-tracking-targets";

const attemptsId = "shot-attempts";

test("identifies dribble metrics without matching unrelated performance stats", () => {
  assert.equal(isDribbleMetric({ name: "Dribbles", label: "Dribbles" }), true);
  assert.equal(isDribbleMetric({ name: "Ball control count", label: "Touches" }), true);
  assert.equal(isDribbleMetric({ name: "Shot attempts", label: "Attempts" }), false);
});

test("reads only positive planned targets for a tracking metric", () => {
  assert.equal(getPlannedMetricTarget({ dribbles: 80 }, "dribbles"), 80);
  assert.equal(getPlannedMetricTarget({ dribbles: 0 }, "dribbles"), null);
  assert.equal(getPlannedMetricTarget(undefined, "dribbles"), null);
});

test("separates dribble targets from actual counts without changing other metrics", () => {
  const result = separateDribbleTargetValues(
    { dribbles: 80, attempts: 25 },
    ["dribbles"],
  );
  assert.deepEqual(result, {
    metricValues: { dribbles: 0, attempts: 25 },
    plannedMetricTargets: { dribbles: 80 },
  });
});

test("preserves the library's five-spot 25-shot default when the workout target is 25", () => {
  const rounds = ["corner-left", "wing-left", "top-of-key", "wing-right", "corner-right"].map((shotLocation) => ({
    shotLocation,
    metricValues: { [attemptsId]: 5 },
  }));

  const result = applyWorkoutPlannedTarget(rounds, attemptsId, 25);

  assert.deepEqual(result.map((round) => round.metricValues[attemptsId]), [5, 5, 5, 5, 5]);
  assert.deepEqual(result.map((round) => round.shotLocation), rounds.map((round) => round.shotLocation));
});

test("scales the same five locations to a saved workout's 100-shot target", () => {
  const rounds = ["corner-left", "wing-left", "top-of-key", "wing-right", "corner-right"].map((shotLocation) => ({
    shotLocation,
    metricValues: { [attemptsId]: 5 },
  }));

  const result = applyWorkoutPlannedTarget(rounds, attemptsId, 100);

  assert.deepEqual(result.map((round) => round.metricValues[attemptsId]), [20, 20, 20, 20, 20]);
  assert.equal(result.reduce((sum, round) => sum + round.metricValues[attemptsId], 0), 100);
});

test("distributes a workout target evenly when a drill has no preset attempt counts", () => {
  const rounds = [{ metricValues: {} }, { metricValues: {} }, { metricValues: {} }];

  const result = applyWorkoutPlannedTarget(rounds, attemptsId, 10);

  assert.deepEqual(result.map((round) => round.metricValues[attemptsId]), [4, 3, 3]);
});

test("does not alter rounds when the target is missing or no metric is linked", () => {
  const rounds = [{ shotLocation: "free-throw", metricValues: { [attemptsId]: 10 } }];

  assert.deepEqual(applyWorkoutPlannedTarget(rounds, attemptsId, 0), rounds);
  assert.deepEqual(applyWorkoutPlannedTarget(rounds, undefined, 20), rounds);
});
