export type PlanMatrixValue = boolean | "3" | "Unlimited" | "Preview + Day 1" | "Full" | "Cohort" | "Pro / Cohort";

export type PlanMatrixRow = {
  id: string;
  feature: string;
  free: PlanMatrixValue;
  pro: PlanMatrixValue;
};

/**
 * Player-facing access comparison grounded in docs/free-pro-feature-matrix.md.
 * Keep presentation-only Hub differences out of this entitlement matrix.
 */
export const FREE_PRO_FEATURE_MATRIX: readonly PlanMatrixRow[] = [
  { id: "drills", feature: "Drill library & daily picks", free: true, pro: true },
  { id: "coach-p", feature: "Standard Coach P / UTC month", free: "3", pro: "Unlimited" },
  { id: "saved-workouts", feature: "Saved personal workouts", free: "3", pro: "Unlimited" },
  { id: "workout-logging", feature: "Build & track workouts", free: true, pro: true },
  { id: "profile-stats", feature: "Profile, game stats, dashboard & history", free: true, pro: true },
  { id: "free-programs", feature: "Free programs", free: true, pro: true },
  { id: "courses", feature: "Courses", free: "Preview + Day 1", pro: "Full" },
  { id: "pro-programs", feature: "Pro-marked programs", free: false, pro: true },
  { id: "journal", feature: "Journal entries", free: true, pro: true },
  { id: "journal-coach-p", feature: "Journal Coach P", free: false, pro: true },
  { id: "project-builder", feature: "PLAYR1 Project builder", free: true, pro: true },
  { id: "project-coaching", feature: "Project check-ins & milestones", free: false, pro: true },
  { id: "custom-workouts", feature: "Human-built custom workouts", free: "Cohort", pro: "Pro / Cohort" },
];
