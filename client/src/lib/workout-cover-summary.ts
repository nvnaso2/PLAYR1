type TargetDrill = {
  drill: { trackShots: boolean | null };
  defaultSets: number | null;
  defaultReps: number | null;
};

export function getWorkoutCoverSummary(
  drills: TargetDrill[],
  estimatedDuration?: number | null,
) {
  const shootingTargets = drills.filter(({ drill }) => drill.trackShots);
  const canTotalShots = shootingTargets.length > 0
    && shootingTargets.length === drills.length
    && shootingTargets.every(({ defaultReps, defaultSets }) => defaultReps != null && (!defaultSets || defaultSets <= 1));

  if (canTotalShots) {
    const totalShots = shootingTargets.reduce((total, entry) => total + (entry.defaultReps ?? 0), 0);
    return `${totalShots} shots`;
  }

  const details = [
    estimatedDuration ? `${estimatedDuration} min` : null,
    `${drills.length} drill${drills.length === 1 ? "" : "s"}`,
  ].filter(Boolean);
  return details.join(" · ");
}
