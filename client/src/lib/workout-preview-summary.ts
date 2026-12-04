export type WorkoutPreviewDrillTarget = {
  defaultDuration?: number | null;
  defaultSets?: number | null;
  defaultReps?: number | null;
  drill: { trackShots?: boolean | null };
};

export type WorkoutPreviewSummary = {
  drillCount: number;
  duration: number | null;
  shots: number | null;
  reps: number | null;
};

export function getWorkoutPreviewSummary(
  estimatedDuration: number | null | undefined,
  drills: WorkoutPreviewDrillTarget[],
): WorkoutPreviewSummary {
  const fallbackDuration = drills.reduce((total, drill) => total + Math.max(0, drill.defaultDuration ?? 0), 0);
  const duration = estimatedDuration != null && estimatedDuration > 0
    ? estimatedDuration
    : fallbackDuration > 0 ? fallbackDuration : null;
  let shots = 0;
  let reps = 0;

  for (const drill of drills) {
    const target = drill.defaultReps ?? 0;
    if (target <= 0) continue;
    const sets = Math.max(1, drill.defaultSets ?? 1);
    if (drill.drill.trackShots) shots += target * sets;
    else reps += target * sets;
  }

  return {
    drillCount: drills.length,
    duration,
    shots: shots || null,
    reps: reps || null,
  };
}
