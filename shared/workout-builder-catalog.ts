import { isCatalogDrill } from "./drill-tag-catalog";

export function getConfirmedWorkoutBuilderDrills<
  T extends { id: string; userId?: string | null; isAiGenerated?: boolean | null; isCatalog?: boolean | null },
>(drills: readonly T[]): T[] {
  return drills.filter(isCatalogDrill);
}
