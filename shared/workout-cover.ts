import type { Drill, WorkoutDrill } from "./schema";

export type WorkoutCoverDrillSource = Pick<
  Drill,
  | "id"
  | "title"
  | "description"
  | "category"
  | "difficulty"
  | "skillTags"
  | "trackShots"
  | "diagramData"
  | "thumbnailUrl"
  | "duration"
> & Partial<Pick<Drill, "drillVariations">> & {
  presetRounds?: Drill["presetRounds"];
};

export type WorkoutCoverDrill = Pick<
  WorkoutDrill,
  "defaultDuration" | "defaultSets" | "defaultReps"
> & {
  variationId?: WorkoutDrill["variationId"];
  drill: WorkoutCoverDrillSource;
  coachingNotes?: string | null;
};
