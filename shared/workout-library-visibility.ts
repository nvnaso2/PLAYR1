export const ANALYTICS_DEMO_WORKOUT_ID_PREFIX = "playr1-demo-training-analytics-workout-";

export function isAnalyticsDemoWorkoutId(workoutId: string): boolean {
  return workoutId.startsWith(ANALYTICS_DEMO_WORKOUT_ID_PREFIX);
}

export function normalizeWorkoutCopyTarget(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
}
