import type { ShootingCohortAssessmentRecord } from "@/lib/shooting-cohort-api";

export type AdminConfidenceHistoryRecord = {
  id: string;
  kind: "full_test";
  typeCode: string;
  overallScore: number;
  pillarScores: [number, number, number, number, number];
  createdAt: string;
};

export type AdminPlayerProgressRow = {
  date: string;
  dateLabel: string;
  fullDateLabel: string;
  catchAndShoot: number | null;
  onTheMove: number | null;
  freeThrows: number | null;
  confidence: number | null;
};

export type LatestProgressMetric = {
  value: number | null;
  createdAt: string | null;
};

export type LatestPlayerProgress = {
  shootingAssessment: ShootingCohortAssessmentRecord | null;
  confidenceRecord: AdminConfidenceHistoryRecord | null;
  catchAndShoot: LatestProgressMetric;
  onTheMove: LatestProgressMetric;
  freeThrows: LatestProgressMetric;
  confidence: LatestProgressMetric;
};

function timestamp(value: string): number {
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function chartDateLabels(date: Date): { dateLabel: string; fullDateLabel: string } {
  return {
    dateLabel: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    fullDateLabel: date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
  };
}

function metricPercent(metric?: { made: number; attempts: number } | null): number | null {
  if (
    !metric ||
    !Number.isFinite(metric.made) ||
    !Number.isFinite(metric.attempts) ||
    metric.made < 0 ||
    metric.attempts <= 0 ||
    metric.made > metric.attempts
  ) {
    return null;
  }
  return Math.round((metric.made / metric.attempts) * 100);
}

function latestByDate<T extends { createdAt: string }>(records: T[]): T | null {
  return [...records]
    .filter((record) => Number.isFinite(timestamp(record.createdAt)))
    .sort((a, b) => timestamp(a.createdAt) - timestamp(b.createdAt))
    .at(-1) ?? null;
}

export function getLatestPlayerProgress(
  assessments: ShootingCohortAssessmentRecord[],
  confidenceRecords: AdminConfidenceHistoryRecord[],
): LatestPlayerProgress {
  const shootingAssessment = latestByDate(assessments.filter((assessment) => assessment.cohortMetrics));
  const confidenceRecord = latestByDate(confidenceRecords);
  const metrics = shootingAssessment?.cohortMetrics;

  return {
    shootingAssessment,
    confidenceRecord,
    catchAndShoot: {
      value: metricPercent(metrics?.catchAndShoot),
      createdAt: shootingAssessment?.createdAt ?? null,
    },
    onTheMove: {
      value: metricPercent(metrics?.onTheMove),
      createdAt: shootingAssessment?.createdAt ?? null,
    },
    freeThrows: {
      value: metricPercent(metrics?.freeThrows),
      createdAt: shootingAssessment?.createdAt ?? null,
    },
    confidence: {
      value: confidenceRecord?.overallScore ?? null,
      createdAt: confidenceRecord?.createdAt ?? null,
    },
  };
}

export function buildAdminPlayerProgressRows(
  assessments: ShootingCohortAssessmentRecord[],
  confidenceRecords: AdminConfidenceHistoryRecord[],
): AdminPlayerProgressRow[] {
  const rows = new Map<string, {
    row: AdminPlayerProgressRow;
    shootingTimestamp: number;
    confidenceTimestamp: number;
  }>();
  const getRow = (createdAt: string) => {
    const date = new Date(createdAt);
    if (!Number.isFinite(date.getTime())) return null;
    const key = localDateKey(date);
    let entry = rows.get(key);
    if (!entry) {
      const labels = chartDateLabels(date);
      entry = {
        row: {
          date: key,
          ...labels,
          catchAndShoot: null,
          onTheMove: null,
          freeThrows: null,
          confidence: null,
        },
        shootingTimestamp: Number.NEGATIVE_INFINITY,
        confidenceTimestamp: Number.NEGATIVE_INFINITY,
      };
      rows.set(key, entry);
    }
    return entry;
  };

  for (const assessment of assessments
    .filter((record) => record.cohortMetrics && Number.isFinite(timestamp(record.createdAt)))
    .sort((a, b) => timestamp(a.createdAt) - timestamp(b.createdAt))) {
    const entry = getRow(assessment.createdAt);
    const recordTimestamp = timestamp(assessment.createdAt);
    if (!entry || recordTimestamp < entry.shootingTimestamp) continue;
    entry.shootingTimestamp = recordTimestamp;
    entry.row.catchAndShoot = metricPercent(assessment.cohortMetrics?.catchAndShoot);
    entry.row.onTheMove = metricPercent(assessment.cohortMetrics?.onTheMove);
    entry.row.freeThrows = metricPercent(assessment.cohortMetrics?.freeThrows);
  }

  for (const record of confidenceRecords
    .filter((entry) => Number.isFinite(timestamp(entry.createdAt)))
    .sort((a, b) => timestamp(a.createdAt) - timestamp(b.createdAt))) {
    const entry = getRow(record.createdAt);
    const recordTimestamp = timestamp(record.createdAt);
    if (!entry || recordTimestamp < entry.confidenceTimestamp) continue;
    entry.confidenceTimestamp = recordTimestamp;
    entry.row.confidence = record.overallScore;
  }

  return [...rows.values()]
    .map((entry) => entry.row)
    .sort((a, b) => a.date.localeCompare(b.date));
}
