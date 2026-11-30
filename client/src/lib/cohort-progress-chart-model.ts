import {
  getShootingCohortProjectionRanges,
  projectShootingCohortProgress,
  SHOOTING_COHORT_PROGRESS_CHECKPOINTS,
  type ShootingCohortApplicationAnswers,
  type ShootingCohortProjectedMetricValues,
  type ShootingCohortProgressCheckpoint,
} from "../../../shared/shooting-cohort";
import type { ShootingConfidenceRecord } from "./shooting-confidence-api";
import type { ShootingCohortAssessmentRecord } from "./shooting-cohort-api";

export const chartMetrics = [
  { key: "catchAndShoot", label: "Catch & Shoot", color: "#ffd84d" },
  { key: "onTheMove", label: "On the Move", color: "#ff5364" },
  { key: "freeThrows", label: "Free Throws", color: "#70f06a" },
  { key: "confidence", label: "Confidence · /100", color: "#63c9f2" },
] as const;

export type ChartMetric = (typeof chartMetrics)[number];
export type MetricKey = ChartMetric["key"];
export type LoggedSeriesKey = `${MetricKey}Logged`;
export type ProjectedSeriesKey = `${MetricKey}Projected`;
export type ProjectionRangeKey = `${MetricKey}ProjectionRange`;

export type CheckpointChartPoint = {
  checkpoint: string;
  dayNumber: number;
  isProjected: boolean;
  confidenceScore: number | null;
  confidenceKind?: ShootingConfidenceRecord["kind"] | null;
} & Record<MetricKey, number | null>
  & Record<LoggedSeriesKey, number | null>
  & Record<ProjectedSeriesKey, number | null>
  & Record<ProjectionRangeKey, [number, number] | null>;

const developmentPreviewValues: Array<ShootingCohortProjectedMetricValues | null> = [
  { catchAndShoot: 54, onTheMove: 42, freeThrows: 76, confidence: null },
  { catchAndShoot: 61, onTheMove: 48, freeThrows: 82, confidence: null },
  null,
];

function percent(metric?: { made: number; attempts: number } | null) {
  return metric && metric.attempts > 0 ? Math.round((metric.made / metric.attempts) * 100) : null;
}

function getRecordForCheckpoint(
  records: ShootingCohortAssessmentRecord[],
  checkpoint: ShootingCohortProgressCheckpoint,
) {
  const candidates = records
    .filter((record) => record.cohortMetrics)
    .filter((record) => checkpoint.type === "baseline"
      ? record.type === "baseline"
      : record.type === "retest" && record.weekNumber === checkpoint.weekNumber)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  return candidates[candidates.length - 1];
}

function getLoggedValues(record?: ShootingCohortAssessmentRecord): ShootingCohortProjectedMetricValues | null {
  const metrics = record?.cohortMetrics;
  if (!metrics) return null;
  return {
    catchAndShoot: percent(metrics.catchAndShoot) ?? 0,
    onTheMove: percent(metrics.onTheMove) ?? 0,
    freeThrows: percent(metrics.freeThrows) ?? 0,
    confidence: metrics.confidence == null ? null : metrics.confidence * 10,
  };
}

export function getMetricSeriesKey(metric: MetricKey): LoggedSeriesKey {
  return `${metric}Logged` as LoggedSeriesKey;
}

export function getMetricProjectedKey(metric: MetricKey): ProjectedSeriesKey {
  return `${metric}Projected` as ProjectedSeriesKey;
}

export function getMetricRangeKey(metric: MetricKey): ProjectionRangeKey {
  return `${metric}ProjectionRange` as ProjectionRangeKey;
}

export function getCohortDayNumber(createdAt: string, cohortStartDate: string): number | null {
  const completedAt = new Date(createdAt);
  const cohortStartedAt = new Date(cohortStartDate);
  if (Number.isNaN(completedAt.getTime()) || Number.isNaN(cohortStartedAt.getTime())) return null;

  const localCalendarDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const elapsedCalendarDays = Math.round((localCalendarDay(completedAt) - localCalendarDay(cohortStartedAt)) / 86_400_000);
  const timeOfDay = (completedAt.getHours() * 60 + completedAt.getMinutes()) / 1_440;
  return elapsedCalendarDays + 1 + timeOfDay;
}

function createEmptyPoint(dayNumber: number, checkpoint: string, isProjected = true): CheckpointChartPoint {
  const point = {
    checkpoint,
    dayNumber,
    isProjected,
    confidenceScore: null,
    confidenceKind: null,
  } as CheckpointChartPoint;

  for (const { key } of chartMetrics) {
    point[key] = null;
    point[getMetricSeriesKey(key)] = null;
    point[getMetricProjectedKey(key)] = null;
    point[getMetricRangeKey(key)] = null;
  }
  return point;
}

export function buildChartData(
  records: ShootingCohortAssessmentRecord[],
  answers: ShootingCohortApplicationAnswers,
  includeDevelopmentPreview: boolean,
  confidenceRecords: ShootingConfidenceRecord[],
  cohortStartDate: string,
): CheckpointChartPoint[] {
  const loggedValues = SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint, index) => {
    const recordValues = getLoggedValues(getRecordForCheckpoint(records, checkpoint));
    return recordValues ?? (includeDevelopmentPreview ? developmentPreviewValues[index] : null);
  });
  const lastLoggedIndex = loggedValues.reduce((lastIndex, values, index) => values ? index : lastIndex, -1);
  const projectedValues: Array<ShootingCohortProjectedMetricValues | null> = [null, null, null];
  const projectedRanges: Array<Record<MetricKey, { low: number; high: number } | null> | null> = [null, null, null];

  if (lastLoggedIndex >= 0) {
    const origin = loggedValues[lastLoggedIndex]!;
    projectedValues[lastLoggedIndex] = origin;
    projectedRanges[lastLoggedIndex] = getShootingCohortProjectionRanges(origin, answers, 0);
    for (let index = lastLoggedIndex + 1; index < SHOOTING_COHORT_PROGRESS_CHECKPOINTS.length; index += 1) {
      const elapsedDays = SHOOTING_COHORT_PROGRESS_CHECKPOINTS[index].dayNumber
        - SHOOTING_COHORT_PROGRESS_CHECKPOINTS[lastLoggedIndex].dayNumber;
      projectedValues[index] = projectShootingCohortProgress(origin, answers, elapsedDays);
      projectedRanges[index] = getShootingCohortProjectionRanges(origin, answers, elapsedDays);
    }
  }

  const checkpointPoints = SHOOTING_COHORT_PROGRESS_CHECKPOINTS.map((checkpoint, index) => {
    const logged = loggedValues[index];
    const projected = projectedValues[index];
    const effective = logged ?? projected;
    const point = createEmptyPoint(checkpoint.dayNumber, checkpoint.label, !logged && Boolean(projected));
    point.confidenceScore = effective?.confidence ?? null;

    for (const { key } of chartMetrics) {
      point[key] = effective?.[key] ?? null;
      point[getMetricSeriesKey(key)] = logged?.[key] ?? null;
      point[getMetricProjectedKey(key)] = projected?.[key] ?? null;
      const range = projectedRanges[index]?.[key] ?? null;
      point[getMetricRangeKey(key)] = range ? [range.low, range.high] : null;
    }
    return point;
  });

  const confidencePoints = confidenceRecords.flatMap((record) => {
    const dayNumber = getCohortDayNumber(record.createdAt, cohortStartDate);
    if (dayNumber === null) return [];
    const dateLabel = new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const confidenceLabel = record.kind === "full_test" ? "Full test" : "Weekly pulse";
    const point = createEmptyPoint(dayNumber, `${confidenceLabel} · ${dateLabel}`, false);
    point.confidenceScore = record.overallScore;
    point.confidenceKind = record.kind;
    point.confidence = record.overallScore;
    point.confidenceLogged = record.overallScore;
    return [point];
  });

  const points = [...checkpointPoints, ...confidencePoints];
  const confidenceAnchors = [
    ...checkpointPoints.flatMap((point) => {
      const score = point.confidenceLogged;
      return score === null ? [] : [{ dayNumber: point.dayNumber, score, point, priority: 0 }];
    }),
    ...confidencePoints.flatMap((point) => {
      const score = point.confidenceScore;
      return score === null ? [] : [{ dayNumber: point.dayNumber, score, point, priority: 1 }];
    }),
  ].sort((a, b) => a.dayNumber - b.dayNumber || a.priority - b.priority);
  const confidenceAnchor = confidenceAnchors[confidenceAnchors.length - 1];

  if (confidenceAnchor) {
    for (const point of checkpointPoints) {
      if (point.confidenceLogged === null) point.confidence = null;
      point.confidenceProjected = null;
      point.confidenceProjectionRange = null;
    }

    const origin: ShootingCohortProjectedMetricValues = {
      catchAndShoot: 0,
      onTheMove: 0,
      freeThrows: 0,
      confidence: confidenceAnchor.score,
    };
    confidenceAnchor.point.confidence = confidenceAnchor.score;
    confidenceAnchor.point.confidenceProjected = confidenceAnchor.score;
    confidenceAnchor.point.confidenceProjectionRange = [confidenceAnchor.score, confidenceAnchor.score];

    const projectionEndDay = Math.max(
      56,
      Math.ceil((confidenceAnchor.dayNumber + 28) / 28) * 28,
    );
    const targetDays = new Set([
      ...SHOOTING_COHORT_PROGRESS_CHECKPOINTS
        .map((checkpoint) => checkpoint.dayNumber)
        .filter((dayNumber) => dayNumber > confidenceAnchor.dayNumber && dayNumber <= projectionEndDay),
      projectionEndDay,
    ]);

    for (const dayNumber of [...targetDays].sort((a, b) => a - b)) {
      const elapsedDays = dayNumber - confidenceAnchor.dayNumber;
      const projectedScore = projectShootingCohortProgress(origin, answers, elapsedDays).confidence;
      const range = getShootingCohortProjectionRanges(origin, answers, elapsedDays).confidence;
      if (projectedScore === null || range === null) continue;

      let point = checkpointPoints.find((candidate) => candidate.dayNumber === dayNumber);
      if (!point) {
        point = createEmptyPoint(dayNumber, `Projected · Day ${Math.round(dayNumber)}`);
        points.push(point);
      }
      point.isProjected = true;
      point.confidence = projectedScore;
      point.confidenceProjected = projectedScore;
      point.confidenceProjectionRange = [range.low, range.high];
      point.confidenceScore = projectedScore;
    }
  }

  if (lastLoggedIndex === SHOOTING_COHORT_PROGRESS_CHECKPOINTS.length - 1) {
    const origin = loggedValues[lastLoggedIndex]!;
    const endDay = SHOOTING_COHORT_PROGRESS_CHECKPOINTS[lastLoggedIndex].dayNumber + 28;
    const elapsedDays = endDay - SHOOTING_COHORT_PROGRESS_CHECKPOINTS[lastLoggedIndex].dayNumber;
    const projected = projectShootingCohortProgress(origin, answers, elapsedDays);
    const ranges = getShootingCohortProjectionRanges(origin, answers, elapsedDays);
    let point = points.find((candidate) => candidate.dayNumber === endDay);
    if (!point) {
      point = createEmptyPoint(endDay, `Projected · Day ${endDay}`);
      points.push(point);
    }
    point.isProjected = true;
    for (const { key } of chartMetrics) {
      if (key === "confidence" && confidenceAnchor) continue;
      point[key] = projected[key];
      point[getMetricProjectedKey(key)] = projected[key];
      const range = ranges[key];
      point[getMetricRangeKey(key)] = range ? [range.low, range.high] : null;
    }
    points.push(point);
  }

  return points.sort((a, b) => a.dayNumber - b.dayNumber);
}

export function getChartDayAxis(points: CheckpointChartPoint[]) {
  const dataDays = points.map((point) => point.dayNumber);
  const min = Math.min(1, ...(dataDays.length ? dataDays : [1]));
  const maxDataDay = Math.max(56, ...(dataDays.length ? dataDays : [56]));
  const max = maxDataDay <= 56 ? 56 : Math.ceil(maxDataDay / 28) * 28;
  const ticks = [1, 28, 56].filter((tick) => tick >= min && tick <= max);
  for (let tick = 84; tick <= max; tick += 28) ticks.push(tick);
  for (let tick = -27; tick >= min; tick -= 28) ticks.unshift(tick);
  return { domain: [min, max] as [number, number], ticks };
}
