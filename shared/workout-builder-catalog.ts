import { DRILL_TAG_CATALOG_IDS } from "./drill-tag-catalog";

export function getConfirmedWorkoutBuilderDrills<
  T extends { id: string; userId?: string | null; isAiGenerated?: boolean | null },
>(drills: readonly T[]): T[] {
  return drills.filter((drill) =>
    DRILL_TAG_CATALOG_IDS.has(drill.id) && !drill.userId && !drill.isAiGenerated
  );
}
