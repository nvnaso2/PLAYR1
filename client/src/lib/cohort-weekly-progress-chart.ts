import type { ShootingCohortAssessmentRecord } from "@/lib/shooting-cohort-api";

export type CohortWeeklyProgressChartRow = {
  weekNumber: number;
  weekLabel: string;
  createdAt: string;
  catchAndShoot: number | null;
  onTheMove: number | null;
  freeThrows: number | null;
  confidence: number | null;
  confidenceScore: number | null;
};

function metricPercent(metric?: { made: number; attempts: number } | null): number | null {
  if (!metric) return null;
  return metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : 0;
}

/**
 * Builds the saved, week-based series used by both player and admin progress charts.
 * If a player has multiple check-ins for one week, the latest saved record is shown.
 */
export function buildCohortWeeklyProgressChartData(
  records: ShootingCohortAssessmentRecord[],
): CohortWeeklyProgressChartRow[] {
  const latestByWeek = new Map<number, ShootingCohortAssessmentRecord>();
  for (const record of [...records].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )) {
    if (record.weekNumber !== null && record.weekNumber !== undefined) {
      latestByWeek.set(record.weekNumber, record);
    }
  }

  return [...latestByWeek.entries()]
    .sort(([a], [b]) => a - b)
    .map(([weekNumber, record]) => {
      const metrics = record.cohortMetrics;
      const confidenceScore = metrics?.confidence ?? null;
      return {
        weekNumber,
        weekLabel: weekNumber === 0 ? "Baseline" : `Week ${weekNumber}`,
        createdAt: record.createdAt,
        catchAndShoot: metricPercent(metrics?.catchAndShoot),
        onTheMove: metricPercent(metrics?.onTheMove),
        freeThrows: metricPercent(metrics?.freeThrows),
        confidence: confidenceScore == null ? null : confidenceScore * 10,
        confidenceScore,
      };
    });
}
