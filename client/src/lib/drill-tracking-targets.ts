export type TrackingPresetRound = {
  shotLocation?: string;
  metricValues: Record<string, number>;
};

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
