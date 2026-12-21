export type CanonicalDrillSyncItem<T extends { title: string }> = {
  sourceId: string;
  fields: T;
};

type ExistingDrill = {
  id: string;
  title: string;
  userId?: string | null;
  isAiGenerated?: boolean | null;
};

export function planCanonicalDrillSync<T extends { title: string }>(
  sourceItems: CanonicalDrillSyncItem<T>[],
  existingDrills: ExistingDrill[],
) {
  const catalogIds = new Set(
    existingDrills
      .filter((drill) => !drill.userId && !drill.isAiGenerated)
      .map((drill) => drill.id),
  );
  const allIds = new Set(existingDrills.map((drill) => drill.id));
  const updates: Array<{ id: string; fields: T }> = [];
  const inserts: Array<{ id: string; fields: T }> = [];
  const conflicts: string[] = [];

  for (const item of sourceItems) {
    if (catalogIds.has(item.sourceId)) {
      updates.push({ id: item.sourceId, fields: item.fields });
    } else if (allIds.has(item.sourceId)) {
      conflicts.push(item.fields.title);
    } else {
      inserts.push({ id: item.sourceId, fields: item.fields });
    }
  }

  return { updates, inserts, conflicts };
}
