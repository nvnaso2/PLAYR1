import type { Drill } from "./schema";

export const BALL_HANDLING_ESTIMATED_DURATION_SECONDS = 60;

type DrillDurationSource = Pick<Drill, "category" | "duration">;

type WorkoutDrillDurationSource = DrillDurationSource & {
  presetRounds?: Drill["presetRounds"];
};

export function getEstimatedDrillDurationSeconds(drill: DrillDurationSource): number | null {
  if (drill.category === "ball-handling") return BALL_HANDLING_ESTIMATED_DURATION_SECONDS;
  return drill.duration && drill.duration > 0 ? drill.duration : null;
}

export function getEstimatedDrillDurationMinutes(drill: DrillDurationSource): number | null {
  const seconds = getEstimatedDrillDurationSeconds(drill);
  return seconds == null ? null : Math.max(1, Math.ceil(seconds / 60));
}

/**
 * Estimates the total time the workout player will show for a catalog drill.
 * Workout templates create one player entry per preset round, so duration is
 * counted once for every configured round. Ball-handling keeps its one-minute
 * per-round estimate regardless of catalog or workout duration overrides.
 */
export function getEstimatedWorkoutDrillDurationMinutes(
  drill: WorkoutDrillDurationSource,
  durationPerRound?: number | null,
): number {
  const rounds = Math.max(1, drill.presetRounds?.length ?? 0);
  const perRound = drill.category === "ball-handling"
    ? 1
    : durationPerRound != null && durationPerRound > 0
      ? Math.round(durationPerRound)
      : getEstimatedDrillDurationMinutes(drill) ?? 0;
  return perRound * rounds;
}
