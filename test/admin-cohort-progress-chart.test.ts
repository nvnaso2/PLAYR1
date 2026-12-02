import assert from "node:assert/strict";
import test from "node:test";
import type { ShootingCohortAssessmentRecord } from "../client/src/lib/shooting-cohort-api";
import {
  buildAdminPlayerProgressRows,
  getLatestPlayerProgress,
  type AdminConfidenceHistoryRecord,
} from "../client/src/lib/admin-cohort-progress-chart";

function assessment(
  id: string,
  createdAt: string,
  values: { catchAndShoot: number; onTheMove: number; freeThrows: number },
): ShootingCohortAssessmentRecord {
  return {
    id,
    userId: "player-1",
    type: "retest",
    protocolVersion: 3,
    freeThrowsMade: values.freeThrows,
    cohortMetrics: {
      catchAndShoot: { made: values.catchAndShoot, attempts: 100 },
      onTheMove: { made: values.onTheMove, attempts: 100 },
      freeThrows: { made: values.freeThrows, attempts: 100 },
    },
    createdAt,
  };
}

function confidence(id: string, createdAt: string, overallScore: number): AdminConfidenceHistoryRecord {
  return {
    id,
    kind: "full_test",
    typeCode: "IFGS-C",
    overallScore,
    pillarScores: [overallScore, overallScore, overallScore, overallScore, overallScore],
    createdAt,
  };
}

test("latest shooting values do not disappear when confidence was recorded later", () => {
  const shooting = assessment("shooting", "2026-12-02T15:00:00.000Z", {
    catchAndShoot: 0,
    onTheMove: 54,
    freeThrows: 80,
  });
  const confidenceRecord = confidence("confidence", "2026-12-03T15:00:00.000Z", 77);
  const latest = getLatestPlayerProgress([shooting], [confidenceRecord]);
  const rows = buildAdminPlayerProgressRows([shooting], [confidenceRecord]);

  assert.equal(latest.catchAndShoot.value, 0);
  assert.equal(latest.catchAndShoot.createdAt, shooting.createdAt);
  assert.equal(latest.confidence.value, 77);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].catchAndShoot, 0);
  assert.equal(rows[1].catchAndShoot, null);
  assert.equal(rows[1].confidence, 77);
});

test("the newest shooting record wins when multiple check-ins share a date", () => {
  const latest = assessment("latest", "2026-12-02T20:00:00.000Z", {
    catchAndShoot: 68,
    onTheMove: 41,
    freeThrows: 86,
  });
  const older = assessment("older", "2026-12-02T10:00:00.000Z", {
    catchAndShoot: 32,
    onTheMove: 20,
    freeThrows: 60,
  });
  const rows = buildAdminPlayerProgressRows([latest, older], []);

  assert.equal(rows.length, 1);
  assert.deepEqual(
    [rows[0].catchAndShoot, rows[0].onTheMove, rows[0].freeThrows],
    [68, 41, 86],
  );
  assert.equal(getLatestPlayerProgress([latest, older], []).catchAndShoot.value, 68);
});

test("empty history stays empty and a saved zero score stays a real value", () => {
  assert.deepEqual(buildAdminPlayerProgressRows([], []), []);
  assert.equal(getLatestPlayerProgress([], []).catchAndShoot.value, null);
  assert.equal(getLatestPlayerProgress([
    assessment("zero", "2026-12-02T15:00:00.000Z", {
      catchAndShoot: 0,
      onTheMove: 0,
      freeThrows: 0,
    }),
  ], []).catchAndShoot.value, 0);
});
