import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDashboardShootingProjection,
  createSampleShootingBaselineHistory,
  type ShootingBaselineHistoryEntry,
  type ShootingBaselineSnapshot,
} from "../client/src/lib/dashboard-shooting-projection";

function snapshot(threes: number, midrange = threes, freeThrows = threes): ShootingBaselineSnapshot {
  return {
    threes: { makes: threes, attempts: 100 },
    midrange: { makes: midrange, attempts: 100 },
    freeThrows: { makes: freeThrows, attempts: 100 },
  };
}

function entry(date: string, threes: number, midrange = threes, freeThrows = threes): ShootingBaselineHistoryEntry {
  return { recordedAt: date, baseline: snapshot(threes, midrange, freeThrows) };
}

test("no saved baseline produces no fabricated shooting projection", () => {
  const chart = buildDashboardShootingProjection(undefined, "annual", 3, "week");

  assert.equal(chart.baselineCount, 0);
  assert.deepEqual(chart.actualPoints, []);
  assert.deepEqual(chart.projectionPoints, []);
});

test("sample history is generated for preview only with recent timestamped tests", () => {
  const now = new Date("2026-12-15T00:00:00.000Z");
  const sample = createSampleShootingBaselineHistory(now);

  assert.equal(sample.length, 7);
  assert.equal(Date.parse(sample.at(-1)!.recordedAt), now.getTime() - 14 * 24 * 60 * 60 * 1000);
  assert.ok(sample.every((point) => point.baseline.threes.attempts === 100));
});

test("one baseline anchors on the left and projects for the selected year", () => {
  const chart = buildDashboardShootingProjection(
    [entry("2026-01-01T00:00:00.000Z", 45, 55, 70)],
    "annual",
    3,
    "week",
  );

  assert.equal(chart.baselineCount, 1);
  assert.equal(chart.isCentered, false);
  assert.equal(chart.actualPoints[0].offsetDays, 0);
  assert.equal(chart.projectionPoints[0].values.threes?.expected, 45);
  assert.equal(chart.projectionPoints.at(-1)?.offsetDays, 365);
  assert.equal(chart.projectionPoints.at(-1)?.values.threes?.high! <= 95, true);
});

test("multiple baselines center the latest result and limit annual history to six months", () => {
  const chart = buildDashboardShootingProjection([
    entry("2025-12-01T00:00:00.000Z", 30),
    entry("2026-07-01T00:00:00.000Z", 40),
    entry("2026-10-01T00:00:00.000Z", 50),
    entry("2026-12-01T00:00:00.000Z", 55),
  ], "annual", 3, "week", new Date("2026-12-15T00:00:00.000Z"));

  assert.equal(chart.baselineCount, 4);
  assert.equal(chart.isCentered, true);
  assert.equal(chart.actualPoints.length, 3);
  assert.equal(chart.actualPoints.at(-1)?.offsetDays, 0);
  assert.ok(chart.actualPoints[0].offsetDays < 0);
  assert.equal(chart.rangeStartOffsetDays, -182.5);
  assert.equal(chart.rangeEndOffsetDays, 182.5);
  assert.equal(chart.todayOffsetDays, 14);
  assert.equal(chart.projectionPoints.at(-1)?.offsetDays, 182.5);
});

test("baselines older than one year do not change the active timeline", () => {
  const chart = buildDashboardShootingProjection([
    entry("2024-01-01T00:00:00.000Z", 25),
    entry("2026-12-01T00:00:00.000Z", 50),
  ], "annual", 3, "week", new Date("2026-12-15T00:00:00.000Z"));

  assert.equal(chart.baselineCount, 1);
  assert.equal(chart.isCentered, false);
  assert.equal(chart.actualPoints.length, 1);
  assert.equal(chart.projectionPoints.at(-1)?.offsetDays, 365);
});

test("month selection narrows the centered history and forecast window", () => {
  const chart = buildDashboardShootingProjection([
    entry("2026-11-20T00:00:00.000Z", 40),
    entry("2026-12-01T00:00:00.000Z", 45),
  ], "monthly", 3, "week");

  assert.equal(chart.historyWindowDays, 15);
  assert.equal(chart.projectionWindowDays, 15);
  assert.deepEqual(chart.actualPoints.map((point) => point.offsetDays), [-11, 0]);
  assert.equal(chart.projectionPoints.at(-1)?.offsetDays, 15);
});

test("today and week views retain broader baseline context and short forecasts", () => {
  const history = [
    entry("2026-08-01T00:00:00.000Z", 35),
    entry("2026-10-20T00:00:00.000Z", 45),
    entry("2026-11-20T00:00:00.000Z", 50),
    entry("2026-12-01T00:00:00.000Z", 55),
  ];
  const today = buildDashboardShootingProjection(history, "daily", 3, "week");
  const week = buildDashboardShootingProjection(history, "weekly", 3, "week");

  assert.equal(today.historyWindowDays, 30);
  assert.equal(today.projectionWindowDays, 7);
  assert.deepEqual(today.actualPoints.map((point) => point.offsetDays), [-11, 0]);
  assert.deepEqual(today.ticks.map((tick) => tick.label), ["−30D", "−15D", "LATEST", "+4D", "+7D"]);

  assert.equal(week.historyWindowDays, 90);
  assert.equal(week.projectionWindowDays, 30);
  assert.deepEqual(week.actualPoints.map((point) => point.offsetDays), [-42, -11, 0]);
  assert.deepEqual(week.ticks.map((tick) => tick.label), ["−90D", "−45D", "LATEST", "+15D", "+30D"]);
});

test("single-baseline today and week views keep a useful near-term forecast", () => {
  const history = [entry("2026-12-01T00:00:00.000Z", 45)];
  const today = buildDashboardShootingProjection(history, "daily", 3, "week");
  const week = buildDashboardShootingProjection(history, "weekly", 3, "week");

  assert.equal(today.projectionWindowDays, 7);
  assert.equal(today.projectionPoints.at(-1)?.offsetDays, 7);
  assert.equal(week.projectionWindowDays, 30);
  assert.equal(week.projectionPoints.at(-1)?.offsetDays, 30);
});

test("training frequency changes the forecast while keeping shot percentages bounded", () => {
  const history = [entry("2026-12-01T00:00:00.000Z", 45, 55, 70)];
  const oneSession = buildDashboardShootingProjection(history, "annual", 1, "week");
  const oneMonthlySession = buildDashboardShootingProjection(history, "annual", 1, "month");
  const fiveSessions = buildDashboardShootingProjection(history, "annual", 5, "week");
  const oneSessionEnd = oneSession.projectionPoints.at(-1)!.values;
  const oneMonthlySessionEnd = oneMonthlySession.projectionPoints.at(-1)!.values;
  const fiveSessionEnd = fiveSessions.projectionPoints.at(-1)!.values;

  assert.ok(oneMonthlySessionEnd.threes!.expected < oneSessionEnd.threes!.expected);
  assert.ok(fiveSessionEnd.threes!.expected > oneSessionEnd.threes!.expected);
  for (const result of [oneMonthlySessionEnd, oneSessionEnd, fiveSessionEnd]) {
    assert.ok(result.threes!.low <= result.threes!.expected);
    assert.ok(result.threes!.expected <= result.threes!.high);
    assert.ok(result.threes!.high <= 95);
    assert.ok(result.freeThrows!.high <= 99);
  }
  const expectedValues = fiveSessions.projectionPoints.map((point) => point.values.threes!.expected);
  const stepChanges = expectedValues.slice(1).map((value, index) => value - expectedValues[index]);
  assert.ok(new Set(stepChanges.map((change) => change.toFixed(2))).size > 3);
  assert.ok(fiveSessionEnd.threes!.high - fiveSessionEnd.threes!.low > 0);
});
