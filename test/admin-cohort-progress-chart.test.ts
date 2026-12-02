import assert from "node:assert/strict";
import test from "node:test";
import type { ShootingCohortAssessmentRecord } from "../client/src/lib/shooting-cohort-api";
import {
  buildAdminPlayerProgressRows,
} from "../client/src/lib/admin-cohort-progress-chart";

function assessment(
  id: string,
  createdAt: string,
  weekNumber: number | null,
  userId: string,
  values: { catchAndShoot: number; onTheMove: number; freeThrows: number },
  confidence: number | null = 7,
): ShootingCohortAssessmentRecord {
  return {
    id,
    userId,
    type: "retest",
    protocolVersion: 3,
    freeThrowsMade: values.freeThrows,
    cohortMetrics: {
      catchAndShoot: { made: values.catchAndShoot, attempts: 100 },
      onTheMove: { made: values.onTheMove, attempts: 100 },
      freeThrows: { made: values.freeThrows, attempts: 100 },
      confidence,
    },
    weekNumber,
    createdAt,
  };
}

test("admin chart uses the same Week 5 check-in values and confidence scale as the player chart", () => {
  const weekFive = assessment("week-five", "2026-12-02T15:00:00.000Z", 5, "player-1", {
    catchAndShoot: 0,
    onTheMove: 54,
    freeThrows: 80,
  });
  weekFive.cohortMetrics!.catchAndShoot = { made: 24, attempts: 50 };
  weekFive.cohortMetrics!.freeThrows = { made: 18, attempts: 20 };
  weekFive.cohortMetrics!.confidence = 8;
  const rows = buildAdminPlayerProgressRows([weekFive], "player-1");

  assert.equal(rows.length, 1);
  assert.equal(rows[0].weekLabel, "Week 5");
  assert.deepEqual(
    [rows[0].catchAndShoot, rows[0].onTheMove, rows[0].freeThrows, rows[0].confidence],
    [48, 54, 90, 80],
  );
  assert.equal(rows[0].confidenceScore, 8);
});

test("latest check-in wins within a week and the rightmost row is the highest saved week", () => {
  const newestWeekFive = assessment("week-five-new", "2026-12-02T20:00:00.000Z", 5, "player-1", {
    catchAndShoot: 68,
    onTheMove: 41,
    freeThrows: 86,
  });
  const olderWeekFive = assessment("week-five-old", "2026-12-02T10:00:00.000Z", 5, "player-1", {
    catchAndShoot: 32,
    onTheMove: 20,
    freeThrows: 60,
  });
  const weekFourSavedLater = assessment("week-four", "2026-12-03T20:00:00.000Z", 4, "player-1", {
    catchAndShoot: 10,
    onTheMove: 20,
    freeThrows: 30,
  });
  const rows = buildAdminPlayerProgressRows([newestWeekFive, weekFourSavedLater, olderWeekFive], "player-1");

  assert.deepEqual(rows.map((row) => row.weekLabel), ["Week 4", "Week 5"]);
  assert.deepEqual(
    [rows[1].catchAndShoot, rows[1].onTheMove, rows[1].freeThrows],
    [68, 41, 86],
  );
  assert.equal(rows.at(-1)?.weekNumber, 5);
});

test("saved zero remains visible, missing metrics stay empty, and other players are excluded", () => {
  const zero = assessment("zero", "2026-12-02T15:00:00.000Z", 5, "player-1", {
    catchAndShoot: 0,
    onTheMove: 0,
    freeThrows: 0,
  }, null);
  const otherPlayer = assessment("other", "2026-12-03T15:00:00.000Z", 6, "player-2", {
    catchAndShoot: 90,
    onTheMove: 90,
    freeThrows: 90,
  });
  const missing = assessment("missing", "2026-12-04T15:00:00.000Z", 7, "player-1", {
    catchAndShoot: 0,
    onTheMove: 0,
    freeThrows: 0,
  });
  missing.cohortMetrics = null;
  const rows = buildAdminPlayerProgressRows([zero, otherPlayer, missing], "player-1");

  assert.deepEqual(rows.map((row) => row.weekLabel), ["Week 5", "Week 7"]);
  assert.equal(rows[0].catchAndShoot, 0);
  assert.equal(rows[0].confidence, null);
  assert.equal(rows[1].catchAndShoot, null);
  assert.equal(rows[1].confidence, null);
  assert.deepEqual(buildAdminPlayerProgressRows([], "player-1"), []);
});
