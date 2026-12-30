import { DRILL_TAG_CATALOG_IDS } from "./drill-tag-catalog";

export function getConfirmedWorkoutBuilderDrills<
  T extends { id: string; userId?: string | null; isAiGenerated?: boolean | null; isCatalog?: boolean | null },
>(drills: readonly T[]): T[] {
  return drills.filter((drill) =>
    !drill.userId
    && !drill.isAiGenerated
    && (DRILL_TAG_CATALOG_IDS.has(drill.id) || drill.isCatalog === true)
  );
}
