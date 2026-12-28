import { isDeepStrictEqual } from "node:util";

export type CanonicalDrillSyncItem<T extends { title: string }> = {
  sourceId: string;
  fields: T;
};

type ExistingDrill<T> = {
  id: string;
  title: string;
  userId?: string | null;
  isAiGenerated?: boolean | null;
  fields?: T;
};

export function planCanonicalDrillSync<T extends { title: string }>(
  sourceItems: CanonicalDrillSyncItem<T>[],
  existingDrills: ExistingDrill<T>[],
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
      const existing = existingDrills.find((drill) => drill.id === item.sourceId);
      if (!existing?.fields || !isDeepStrictEqual(existing.fields, item.fields)) {
        updates.push({ id: item.sourceId, fields: item.fields });
      }
    } else if (allIds.has(item.sourceId)) {
      conflicts.push(item.fields.title);
    } else {
      inserts.push({ id: item.sourceId, fields: item.fields });
    }
  }

  return { updates, inserts, conflicts };
}

export type CanonicalDrillMetric = {
  template: {
    name: string;
    label: string;
    type: string;
    unit: string | null;
    formula: string | null;
    formulaInputs: string[] | null;
    category: string | null;
  };
  sortOrder: number;
  isRequired: boolean;
};

type ExistingDrillMetric = {
  drillId: string;
  templateName: string;
  sortOrder: number;
  isRequired: boolean;
};

export function planCanonicalDrillMetricSync(
  sourceItems: Array<{ sourceId: string; metrics: CanonicalDrillMetric[] }>,
  existingMetrics: ExistingDrillMetric[],
) {
  const byDrillId = new Map<string, ExistingDrillMetric[]>();
  for (const metric of existingMetrics) {
    const metrics = byDrillId.get(metric.drillId) ?? [];
    metrics.push(metric);
    byDrillId.set(metric.drillId, metrics);
  }

  return sourceItems.flatMap((item) => {
    const desired = item.metrics.map(({ template, ...association }) => ({
      templateName: template.name,
      ...association,
    })).sort((left, right) => left.sortOrder - right.sortOrder || left.templateName.localeCompare(right.templateName));
    const existing = (byDrillId.get(item.sourceId) ?? [])
      .map(({ templateName, sortOrder, isRequired }) => ({ templateName, sortOrder, isRequired }))
      .sort((left, right) => left.sortOrder - right.sortOrder || left.templateName.localeCompare(right.templateName));
    return isDeepStrictEqual(existing, desired)
      ? []
      : [{ drillId: item.sourceId, metrics: item.metrics }];
  });
}
