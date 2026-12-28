import { getEstimatedWorkoutDrillDurationMinutes } from "@shared/drill-duration";
import type { Drill } from "@shared/schema";

export type WorkoutPreviewDrillTarget = {
  defaultDuration?: number | null;
  defaultSets?: number | null;
  defaultReps?: number | null;
  drill: {
    trackShots?: boolean | null;
    category?: Drill["category"] | null;
    duration?: number | null;
    presetRounds?: Drill["presetRounds"];
  };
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
  const hasBallHandling = drills.some((drill) => drill.drill.category === "ball-handling");
  const hasRoundMetadata = drills.some((drill) => Array.isArray(drill.drill.presetRounds));
  const adjustedDuration = hasRoundMetadata || hasBallHandling
    ? drills.reduce((total, drill) => total + getEstimatedWorkoutDrillDurationMinutes(
      {
        category: drill.drill.category ?? "workouts",
        duration: drill.drill.duration ?? null,
        presetRounds: drill.drill.presetRounds,
      },
      drill.defaultDuration,
    ), 0)
    : null;
  const duration = adjustedDuration != null
    ? adjustedDuration || null
    : estimatedDuration != null && estimatedDuration > 0
      ? estimatedDuration
      : drills.reduce((total, drill) => total + Math.max(0, drill.defaultDuration ?? 0), 0) || null;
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
