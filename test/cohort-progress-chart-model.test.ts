import assert from "node:assert/strict";
import test from "node:test";
import type { ShootingCohortApplicationAnswers } from "../shared/shooting-cohort";
import {
  buildChartData,
  getMetricProjectedKey,
  getMetricRangeKey,
  getMetricSeriesKey,
} from "../client/src/lib/cohort-progress-chart-model";
import type { ShootingConfidenceRecord } from "../client/src/lib/shooting-confidence-api";
import type { ShootingCohortAssessmentRecord } from "../client/src/lib/shooting-cohort-api";

const answers = {
  practiceDays: ["Monday", "Wednesday", "Friday"],
  sessionMinutes: 45,
  weeklyShots: 250,
  focusAreas: ["catch-and-shoot", "off-the-dribble"],
} as unknown as ShootingCohortApplicationAnswers;

function confidenceRecord(createdAt: string, overallScore = 72): ShootingConfidenceRecord {
  return {
    id: `confidence-${createdAt}`,
    kind: "full_test",
    answers: [],
    typeCode: "IFGS-C",
    overallScore,
    pillarScores: [70, 72, 74, 68, 76],
    dimensionScores: [60, 55, 65, 70, 50],
    createdAt,
  };
}

function day56Assessment(): ShootingCohortAssessmentRecord {
  return {
    id: "day-56",
    userId: "player",
    type: "retest",
    protocolVersion: 1,
    freeThrowsMade: 0,
    cohortMetrics: {
      catchAndShoot: { made: 62, attempts: 100 },
      onTheMove: { made: 48, attempts: 100 },
      freeThrows: { made: 78, attempts: 100 },
      confidence: null,
    },
    weekNumber: 8,
    createdAt: "2027-01-26T00:00:00.000Z",
  };
}

function day28Assessment(): ShootingCohortAssessmentRecord {
  return {
    ...day56Assessment(),
    id: "day-28",
    type: "retest",
    weekNumber: 4,
  };
}

test("a late Day 1 confidence result is pinned to the Day 1 milestone and projected", () => {
  const points = buildChartData(
    [],
    answers,
    false,
    [confidenceRecord("2026-12-15T00:00:00.000Z", 72)],
    "2026-12-01T00:00:00.000Z",
  );
  const scorePoint = points.find((point) => point.confidenceKind === "full_test");
  const projectionPoint = points.find((point) => point.dayNumber === 56);

  assert.ok(scorePoint);
  assert.equal(scorePoint.dayNumber, 1);
  assert.equal(scorePoint.confidenceLogged, 72);
  assert.equal(scorePoint.confidenceSavedAt, "2026-12-15T00:00:00.000Z");
  assert.equal(scorePoint.confidenceProjected, 72);
  assert.ok(projectionPoint);
  assert.ok((projectionPoint.confidenceProjected ?? 0) > 72);
  assert.ok(projectionPoint.confidenceProjectionRange);
  assert.equal(projectionPoint.catchAndShoot, null);
  assert.equal(points.some((point) => point.dayNumber >= 15 && point.dayNumber < 16), false);
});

test("late confidence tests occupy only the Day 1, Day 28, and Day 56 chart locations", () => {
  const start = "2026-12-01T00:00:00.000Z";
  const points = buildChartData([], answers, false, [
    confidenceRecord("2027-02-08T00:00:00.000Z", 88),
    confidenceRecord("2026-12-18T00:00:00.000Z", 62),
    confidenceRecord("2027-01-04T00:00:00.000Z", 74),
  ], start);

  assert.deepEqual(
    points.filter((point) => point.confidenceKind === "full_test").map((point) => [point.dayNumber, point.confidenceLogged]),
    [[1, 62], [28, 74], [56, 88]],
  );
  assert.equal(points.some((point) => point.dayNumber > 18 && point.dayNumber < 19), false);
  assert.equal(points.find((point) => point.dayNumber === 1)?.confidenceProjected, null);
  assert.equal(points.find((point) => point.dayNumber === 28)?.confidenceProjected, null);
  assert.equal(typeof points.find((point) => point.dayNumber === 56)?.confidenceProjected, "number");
});

test("a final shooting checkpoint receives a connected forecast beyond Day 56", () => {
  const points = buildChartData(
    [day56Assessment()],
    answers,
    false,
    [],
    "2026-12-01T00:00:00.000Z",
  );
  const checkpoint = points.find((point) => point.checkpoint === "Day 56");
  const forecast = points.find((point) => point.dayNumber === 84);

  assert.ok(checkpoint);
  assert.ok(forecast);
  for (const metric of ["catchAndShoot", "onTheMove", "freeThrows"] as const) {
    assert.equal(checkpoint[getMetricProjectedKey(metric)], checkpoint[getMetricSeriesKey(metric)]);
    assert.ok(forecast[getMetricProjectedKey(metric)] !== null);
    assert.ok(forecast[getMetricRangeKey(metric)]);
  }
});

test("a saved Day 28 checkpoint stays marked as logged and keeps its dot value", () => {
  const points = buildChartData(
    [day28Assessment()],
    answers,
    false,
    [],
    "2026-12-01T00:00:00.000Z",
  );
  const checkpoint = points.find((point) => point.checkpoint === "Day 28");

  assert.ok(checkpoint);
  assert.equal(checkpoint.isProjected, false);
  for (const metric of ["catchAndShoot", "onTheMove", "freeThrows"] as const) {
    const loggedValue = checkpoint[getMetricSeriesKey(metric)];
    assert.equal(typeof loggedValue, "number");
    assert.equal(checkpoint[metric], loggedValue);
    assert.equal(checkpoint[getMetricProjectedKey(metric)], loggedValue);
  }
});
