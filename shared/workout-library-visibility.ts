export const ANALYTICS_DEMO_WORKOUT_ID_PREFIX = "playr1-demo-training-analytics-workout-";

export function isAnalyticsDemoWorkoutId(workoutId: string): boolean {
  return workoutId.startsWith(ANALYTICS_DEMO_WORKOUT_ID_PREFIX);
}

export function normalizeWorkoutCopyTarget(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
}

export function getWorkoutLibraryVisibleDrills<T>(drills: readonly T[], isLocked: boolean): T[] {
  return isLocked ? drills.slice(0, 1) : [...drills];
}

export function filterOutSavedCatalogCopies<T extends { id: string }>(
  userWorkouts: readonly T[],
  catalogWorkouts: readonly { savedCopyId?: string | null }[],
): T[] {
  const savedCopyIds = new Set(
    catalogWorkouts
      .map(({ savedCopyId }) => savedCopyId)
      .filter((id): id is string => Boolean(id)),
  );
  return userWorkouts.filter((workout) => !savedCopyIds.has(workout.id));
}
