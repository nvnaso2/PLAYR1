export type TrackingPresetRound = {
  shotLocation?: string;
  metricValues: Record<string, number>;
};

export function isDribbleMetric(metric: { name: string; label?: string | null }): boolean {
  return /dribble|handle|ball control/i.test(`${metric.name} ${metric.label ?? ""}`);
}

export function getPlannedMetricTarget(
  plannedTargets: Record<string, number> | null | undefined,
  metricTemplateId: string,
): number | null {
  const target = Number(plannedTargets?.[metricTemplateId]);
  return Number.isFinite(target) && target > 0 ? target : null;
}

export function separateDribbleTargetValues(
  metricValues: Record<string, number>,
  dribbleMetricTemplateIds: readonly string[],
): { metricValues: Record<string, number>; plannedMetricTargets: Record<string, number> } {
  const actualValues = { ...metricValues };
  const plannedMetricTargets: Record<string, number> = {};

  for (const metricTemplateId of dribbleMetricTemplateIds) {
    const target = Number(metricValues[metricTemplateId] ?? 0);
    if (!Number.isFinite(target) || target <= 0) continue;
    plannedMetricTargets[metricTemplateId] = target;
    actualValues[metricTemplateId] = 0;
  }

  return { metricValues: actualValues, plannedMetricTargets };
}

export function applyWorkoutPlannedTarget(
  rounds: readonly TrackingPresetRound[],
  metricTemplateId: string | undefined,
  plannedReps: number | null | undefined,
): TrackingPresetRound[] {
  const target = Number(plannedReps);
  if (!metricTemplateId || !Number.isFinite(target) || target <= 0 || rounds.length === 0) {
    return [...rounds];
  }

  const currentValues = rounds.map((round) => {
    const value = Number(round.metricValues[metricTemplateId] ?? 0);
    return Number.isFinite(value) && value > 0 ? value : 0;
  });
  const currentTotal = currentValues.reduce((total, value) => total + value, 0);
  if (currentTotal === target) return [...rounds];

  const adjusted = rounds.map((round, index) => {
    const weight = currentTotal > 0 ? currentValues[index] / currentTotal : 1 / rounds.length;
    return {
      ...round,
      metricValues: {
        ...round.metricValues,
        [metricTemplateId]: Math.floor(target * weight),
      },
    };
  });

  const assigned = adjusted.reduce(
    (total, round) => total + round.metricValues[metricTemplateId],
    0,
  );
  const remainder = target - assigned;
  if (remainder !== 0) {
    adjusted[0] = {
      ...adjusted[0],
      metricValues: {
        ...adjusted[0].metricValues,
        [metricTemplateId]: adjusted[0].metricValues[metricTemplateId] + remainder,
      },
    };
  }

  return adjusted;
}
