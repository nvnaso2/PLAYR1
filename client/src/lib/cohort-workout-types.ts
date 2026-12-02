export type CohortWorkoutDrillDetails = {
  id: string;
  drillId: string;
  variationId?: string | null;
  sortOrder?: number | null;
  defaultDuration?: number | null;
  defaultSets?: number | null;
  defaultReps?: number | null;
  coachingNotes?: string | null;
  drill?: {
    id: string;
    title: string;
    description?: string | null;
    drillVariations?: Array<{
      id: string;
      title: string;
      description?: string | null;
      targetReps?: number | null;
      durationSeconds?: number | null;
    }>;
  } | null;
};

export type CohortWorkoutBundle = {
  workout: {
    id: string;
    name: string;
    description?: string | null;
    estimatedDuration?: number | null;
  };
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
