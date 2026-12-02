export const MAX_WORKOUT_COVER_DRILLS = 3;

export function getWorkoutCoverDrills<T>(drills: T[]): T[] {
  return drills.slice(0, MAX_WORKOUT_COVER_DRILLS);
}
