import type { Drill } from "./schema";

export const BALL_HANDLING_ESTIMATED_DURATION_SECONDS = 60;

type DrillDurationSource = Pick<Drill, "category" | "duration">;

export function getEstimatedDrillDurationSeconds(drill: DrillDurationSource): number | null {
  if (drill.category === "ball-handling") return BALL_HANDLING_ESTIMATED_DURATION_SECONDS;
  return drill.duration && drill.duration > 0 ? drill.duration : null;
}

export function getEstimatedDrillDurationMinutes(drill: DrillDurationSource): number | null {
  const seconds = getEstimatedDrillDurationSeconds(drill);
  return seconds == null ? null : Math.max(1, Math.ceil(seconds / 60));
}
