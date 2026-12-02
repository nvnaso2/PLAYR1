import type { Drill, Workout, WorkoutDrill } from "@shared/schema";

export type CohortWorkoutDrillDetails = WorkoutDrill & { drill: Drill };

export type CohortWorkoutBundle = {
  workout: Pick<Workout, "id" | "name" | "description" | "estimatedDuration">;
  drills: CohortWorkoutDrillDetails[];
};

export type CohortWorkoutAssignmentDetails = {
  id: string;
  requestId?: string | null;
  playerId: string;
  workoutId: string;
  cohortWeek?: number | null;
  cohortDay?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  completedAt?: string | null;
  workout?: CohortWorkoutBundle | null;
};
