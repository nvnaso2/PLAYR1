export type ShootingBaselineMetric = {
  makes: number;
  attempts: number;
};

export type ShootingBaselineSnapshot = {
  threes: ShootingBaselineMetric;
  midrange: ShootingBaselineMetric;
  freeThrows: ShootingBaselineMetric;
};

export type ShootingBaselineHistoryEntry = {
  recordedAt: string;
  baseline: ShootingBaselineSnapshot;
  legacy?: boolean;
};

export type ShootingProjectionPeriod = "daily" | "weekly" | "monthly" | "annual";
export type ShootingProjectionMetricKey = "threes" | "midrange" | "freeThrows";
export type ShootingProjectionChartKey = "threePoint" | "midRange" | "freeThrows";

export const SHOOTING_PROJECTION_SERIES: Array<{
  key: ShootingProjectionMetricKey;
  chartKey: ShootingProjectionChartKey;
  label: string;
  color: string;
  ceiling: number;
}> = [
  { key: "threes", chartKey: "threePoint", label: "3PT", color: "#ffd84d", ceiling: 95 },
  { key: "midrange", chartKey: "midRange", label: "MID", color: "#ff5364", ceiling: 95 },
  { key: "freeThrows", chartKey: "freeThrows", label: "FT", color: "#70f06a", ceiling: 99 },
];

export type ShootingProjectionActualPoint = {
  offsetDays: number;
  recordedAt: string;
  legacy?: boolean;
  values: Partial<Record<ShootingProjectionMetricKey, number>>;
  attempts: Partial<Record<ShootingProjectionMetricKey, number>>;
};

export type ShootingProjectionValue = {
  expected: number;
  low: number;
  high: number;
};

export type ShootingProjectionFuturePoint = {
  offsetDays: number;
  values: Partial<Record<ShootingProjectionMetricKey, ShootingProjectionValue>>;
};

export type ShootingProjectionChartData = {
  baselineCount: number;
  isCentered: boolean;
  historyWindowDays: number;
  projectionWindowDays: number;
  rangeStartOffsetDays: number;
  rangeEndOffsetDays: number;
  todayOffsetDays: number | null;
  actualPoints: ShootingProjectionActualPoint[];
  projectionPoints: ShootingProjectionFuturePoint[];
  ticks: Array<{ offsetDays: number; label: string }>;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function readPercentage(metric: ShootingBaselineMetric | undefined): number | null {
  if (!metric || !Number.isFinite(metric.makes) || !Number.isFinite(metric.attempts) || metric.attempts <= 0) {
    return null;
  }
  return clamp((metric.makes / metric.attempts) * 100, 0, 100);
}

function periodDays(period: ShootingProjectionPeriod): number {
  if (period === "annual") return 365;
  if (period === "monthly") return 30;
  if (period === "weekly") return 7;
  return 1;
}

function tickLabels(period: ShootingProjectionPeriod, isCentered: boolean, historyDays: number, futureDays: number) {
  if (isCentered) {
    if (period === "annual") {
      return [
        { offsetDays: -historyDays, label: "−6 MO" },
        { offsetDays: -historyDays / 2, label: "−3 MO" },
        { offsetDays: 0, label: "LATEST" },
        { offsetDays: futureDays / 2, label: "+3 MO" },
        { offsetDays: futureDays, label: "+6 MO" },
      ];
    }
    if (period === "monthly") {
      return [
        { offsetDays: -historyDays, label: "−15D" },
        { offsetDays: -historyDays / 2, label: "−1 WK" },
        { offsetDays: 0, label: "LATEST" },
        { offsetDays: futureDays / 2, label: "+1 WK" },
        { offsetDays: futureDays, label: "+15D" },
      ];
    }
    const unit = period === "weekly" ? "D" : "H";
    const offsetLabel = (days: number, sign: string) => {
      const value = period === "weekly" ? days : days * 24;
      const formatted = Number(value.toFixed(1)).toString();
      return `${sign}${formatted}${unit}`;
    };
    return [
      { offsetDays: -historyDays, label: offsetLabel(historyDays, "−") },
      { offsetDays: -historyDays / 2, label: offsetLabel(historyDays / 2, "−") },
      { offsetDays: 0, label: "LATEST" },
      { offsetDays: futureDays / 2, label: offsetLabel(futureDays / 2, "+") },
      { offsetDays: futureDays, label: offsetLabel(futureDays, "+") },
    ];
  }

  if (period === "annual") {
    return [
      { offsetDays: 0, label: "BASELINE" },
      { offsetDays: futureDays / 4, label: "+3 MO" },
      { offsetDays: futureDays / 2, label: "+6 MO" },
      { offsetDays: (futureDays * 3) / 4, label: "+9 MO" },
      { offsetDays: futureDays, label: "+12 MO" },
    ];
  }
  if (period === "monthly") {
    return [
      { offsetDays: 0, label: "BASELINE" },
      { offsetDays: futureDays / 4, label: "+1 WK" },
      { offsetDays: futureDays / 2, label: "+2 WK" },
      { offsetDays: (futureDays * 3) / 4, label: "+3 WK" },
      { offsetDays: futureDays, label: "+1 MO" },
    ];
  }
  if (period === "weekly") {
    return [
      { offsetDays: 0, label: "BASELINE" },
      { offsetDays: futureDays / 4, label: "+2D" },
      { offsetDays: futureDays / 2, label: "+3.5D" },
      { offsetDays: (futureDays * 3) / 4, label: "+5D" },
      { offsetDays: futureDays, label: "+1 WK" },
    ];
  }
  return [
    { offsetDays: 0, label: "BASELINE" },
    { offsetDays: futureDays / 4, label: "+6H" },
    { offsetDays: futureDays / 2, label: "+12H" },
    { offsetDays: (futureDays * 3) / 4, label: "+18H" },
    { offsetDays: futureDays, label: "+1D" },
  ];
}

function weightedAnnualTrend(
  points: ShootingProjectionActualPoint[],
  key: ShootingProjectionMetricKey,
): { annualChange: number; confidence: number } {
  const observations = points.flatMap((point) => {
    const value = point.values[key];
    const attempts = point.attempts?.[key];
    const timestamp = Date.parse(point.recordedAt);
    if (value === undefined || !Number.isFinite(timestamp)) return [];
    return [{ x: point.offsetDays / 365, y: value, weight: Math.max(0.5, Math.sqrt((attempts ?? 25) / 25)) }];
  });
  if (observations.length < 2) return { annualChange: 0, confidence: 0 };

  const spanDays = (Math.max(...observations.map((point) => point.x)) - Math.min(...observations.map((point) => point.x))) * 365;
  if (spanDays <= 0) return { annualChange: 0, confidence: 0 };

  const totalWeight = observations.reduce((sum, point) => sum + point.weight, 0);
  const meanX = observations.reduce((sum, point) => sum + point.x * point.weight, 0) / totalWeight;
  const meanY = observations.reduce((sum, point) => sum + point.y * point.weight, 0) / totalWeight;
  const variance = observations.reduce((sum, point) => sum + point.weight * (point.x - meanX) ** 2, 0);
  if (variance <= 0) return { annualChange: 0, confidence: 0 };
  const covariance = observations.reduce((sum, point) => sum + point.weight * (point.x - meanX) * (point.y - meanY), 0);
  const sampleConfidence = Math.min(0.85, 0.25 + (observations.length - 2) * 0.1);
  const timeConfidence = spanDays / (spanDays + 30);
  return {
    annualChange: covariance / variance,
    confidence: sampleConfidence * timeConfidence,
  };
}

export function buildDashboardShootingProjection(
  history: ShootingBaselineHistoryEntry[] | undefined,
  period: ShootingProjectionPeriod,
  trainingDaysPerUnit: number | undefined,
  trainingPeriodUnit: "week" | "month" | undefined,
  now: Date = new Date(),
): ShootingProjectionChartData {
  const allHistory = (history ?? [])
    .map((entry, index) => ({ entry, index, timestamp: Date.parse(entry.recordedAt) }))
    .filter(({ entry, timestamp }) => Number.isFinite(timestamp) && !!entry.baseline)
    .sort((a, b) => a.timestamp - b.timestamp || a.index - b.index);
  const latestTimestamp = allHistory.at(-1)?.timestamp;
  const parsedHistory = latestTimestamp === undefined
    ? []
    : allHistory.filter(({ timestamp }) => timestamp >= latestTimestamp - 365 * DAY_MS);

  const baselineCount = parsedHistory.length;
  const isCentered = baselineCount > 1;
  const selectedRangeDays = periodDays(period);
  const historyWindowDays = isCentered ? selectedRangeDays / 2 : 0;
  const projectionWindowDays = isCentered ? selectedRangeDays / 2 : selectedRangeDays;
  const rangeStartOffsetDays = isCentered ? -historyWindowDays : 0;
  const rangeEndOffsetDays = projectionWindowDays;

  if (baselineCount === 0) {
    return {
      baselineCount,
      isCentered,
      historyWindowDays,
      projectionWindowDays,
      rangeStartOffsetDays,
      rangeEndOffsetDays,
      todayOffsetDays: null,
      actualPoints: [],
      projectionPoints: [],
      ticks: [],
    };
  }

  const latest = parsedHistory[parsedHistory.length - 1];
  const latestBaselineTimestamp = latest.timestamp;
  const todayOffsetDays = Math.max(0, (now.getTime() - latestBaselineTimestamp) / DAY_MS);
  const cutoffTimestamp = latestBaselineTimestamp - historyWindowDays * DAY_MS;
  const visibleHistory = parsedHistory.filter(({ timestamp }, index) =>
    timestamp >= cutoffTimestamp || index === parsedHistory.length - 1,
  );
  const actualPoints: ShootingProjectionActualPoint[] = visibleHistory.map(({ entry, timestamp }) => {
    const values: Partial<Record<ShootingProjectionMetricKey, number>> = {};
    const attempts: Partial<Record<ShootingProjectionMetricKey, number>> = {};
    for (const series of SHOOTING_PROJECTION_SERIES) {
      const metric = entry.baseline[series.key];
      const percentage = readPercentage(metric);
      if (percentage !== null) {
        values[series.key] = percentage;
        attempts[series.key] = metric.attempts;
      }
    }
    return {
      offsetDays: (timestamp - latestBaselineTimestamp) / DAY_MS,
      recordedAt: entry.recordedAt,
      legacy: entry.legacy,
      values,
      attempts,
    };
  });

  const sessionsPerWeek = Math.min(
    7,
    Math.max(1, trainingDaysPerUnit ?? 1) * (trainingPeriodUnit === "month" ? 12 / 52 : 1),
  );
  const trainingDose = Math.pow(sessionsPerWeek, 0.7);
  const intervals = period === "annual" ? 12 : 4;
  const projectionPoints: ShootingProjectionFuturePoint[] = [];

  for (let step = 0; step <= intervals; step += 1) {
    const elapsedDays = (projectionWindowDays * step) / intervals;
    const years = elapsedDays / 365;
    const values: Partial<Record<ShootingProjectionMetricKey, ShootingProjectionValue>> = {};

    for (const series of SHOOTING_PROJECTION_SERIES) {
      const latestMetric = latest.entry.baseline[series.key];
      const start = readPercentage(latestMetric);
      if (start === null) continue;

      const ceiling = Math.max(start, series.ceiling);
      const potential = ceiling - start;
      const rate = 0.12 + 0.16 * (1 - start / 100);
      const scheduleBasedAnnualGain = potential * (1 - Math.exp(-rate * trainingDose));
      const trend = weightedAnnualTrend(actualPoints, series.key);
      // Short histories are shrunk toward the schedule-based forecast so a brief hot or cold stretch
      // cannot be annualized into an unrealistic prediction.
      const limitedObservedGain = clamp(
        trend.annualChange,
        -scheduleBasedAnnualGain * 0.35,
        scheduleBasedAnnualGain * 1.8,
      );
      const annualGain = scheduleBasedAnnualGain * (1 - trend.confidence) + limitedObservedGain * trend.confidence;
      const progress = (1 - Math.exp(-2.8 * years)) / (1 - Math.exp(-2.8));
      const expected = clamp(start + annualGain * progress, 0, ceiling);
      const uncertainty = years * (2.6 + trainingDose * 0.65);
      values[series.key] = {
        expected: Math.round(expected * 10) / 10,
        low: Math.round(clamp(expected - uncertainty, 0, ceiling) * 10) / 10,
        high: Math.round(clamp(expected + uncertainty, 0, ceiling) * 10) / 10,
      };
    }

    projectionPoints.push({ offsetDays: elapsedDays, values });
  }

  return {
    baselineCount,
    isCentered,
    historyWindowDays,
    projectionWindowDays,
    rangeStartOffsetDays,
    rangeEndOffsetDays,
    todayOffsetDays: todayOffsetDays > 0 && todayOffsetDays <= projectionWindowDays ? todayOffsetDays : null,
    actualPoints,
    projectionPoints,
    ticks: tickLabels(period, isCentered, historyWindowDays, projectionWindowDays),
  };
}
