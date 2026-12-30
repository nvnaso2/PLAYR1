import {
  DAY_TWO_RANGE_WORKOUT_ID,
  DAY_THREE_VOLUME_WORKOUT_ID,
  DAY_FIVE_GAME_LIKE_WORKOUT_ID,
  SHOOTING_BASELINE_WORKOUT_ID,
} from "@shared/onboarding-workout-ids";

export const FREE_SAVED_WORKOUT_LIMIT = 3;
export const FREE_WORKOUT_LIBRARY_IDS = new Set([
  DAY_TWO_RANGE_WORKOUT_ID,
  DAY_THREE_VOLUME_WORKOUT_ID,
  DAY_FIVE_GAME_LIKE_WORKOUT_ID,
  SHOOTING_BASELINE_WORKOUT_ID,
]);

export function isProPlan(plan?: string | null): boolean {
  return plan === "pro" || plan === "pro-infinity";
}

export function isFreeWorkoutLibraryWorkout(workoutId: string): boolean {
  return FREE_WORKOUT_LIBRARY_IDS.has(workoutId);
}

export function isWorkoutLibraryLocked(
  workoutId: string,
  hasProAccess: boolean,
  isAdmin: boolean,
  isUserOwned: boolean,
): boolean {
  return !hasProAccess && !isAdmin && !isUserOwned && !isFreeWorkoutLibraryWorkout(workoutId);
}

export function getSavedWorkoutLimit(plan?: string | null): number | null {
  return isProPlan(plan) ? null : FREE_SAVED_WORKOUT_LIMIT;
}

export function isWorkoutBuilderDrillLocked(plan: string | null | undefined, drillIndex: number): boolean {
  return !isProPlan(plan) && drillIndex > 0;
}

export function isAtSavedWorkoutLimit(savedCount: number, limit: number | null): boolean {
  return limit !== null && savedCount >= limit;
}

export function countSavedWorkouts(workouts: ReadonlyArray<{ isAssigned?: boolean }>): number {
  return workouts.reduce((count, workout) => count + (workout.isAssigned ? 0 : 1), 0);
}