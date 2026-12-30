export type PlanMatrixValue = boolean | "3" | "Core 4" | "Unlimited" | "Basic" | "Pro";

export type PlanMatrixRow = {
  id: string;
  feature: string;
  free: PlanMatrixValue;
  pro: PlanMatrixValue;
};

/**
 * Compact player-facing Free vs Pro offer comparison.
 */
export const FREE_PRO_FEATURE_MATRIX: readonly PlanMatrixRow[] = [
  { id: "drill-library", feature: "Drill Library", free: true, pro: true },
  { id: "track-workouts-stats", feature: "Track Workouts & Game Stats", free: true, pro: true },
  { id: "game-insight-quizzes", feature: "Game Insight Quizzes", free: true, pro: true },
  { id: "workout-library", feature: "Workout Library", free: "Core 4", pro: "Unlimited" },
  { id: "coach-p", feature: "Coach P Messages", free: "3", pro: "Unlimited" },
  { id: "saved-workouts", feature: "Saved Workouts", free: "3", pro: "Unlimited" },
  { id: "workout-builder", feature: "Workout Builder", free: "Basic", pro: "Pro" },
];

export function getFreeProFeatureMatrix(coursesAvailable: boolean): readonly PlanMatrixRow[] {
  return coursesAvailable
    ? [...FREE_PRO_FEATURE_MATRIX, { id: "full-courses", feature: "Full Course Access", free: false, pro: true }]
    : FREE_PRO_FEATURE_MATRIX;
}
