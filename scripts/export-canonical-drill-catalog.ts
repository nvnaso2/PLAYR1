import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { asc, eq, inArray } from "drizzle-orm";
import { db, pool } from "../server/db";
import {
  drills,
  drillMetrics,
  metricTemplates,
  type Drill,
} from "../shared/schema";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";

const drillFieldNames = [
  "title",
  "description",
  "category",
  "difficulty",
  "skillTags",
  "workoutTags",
  "tagsReviewed",
  "tagReviewStage",
  "tagReviewNeeds",
  "drillVariations",
  "variationOfDrillId",
  "videoLibraryId",
  "pdfLibraryId",
  "videoUrl",
  "thumbnailUrl",
  "diagramData",
  "pdfUrl",
  "duration",
  "equipment",
  "tips",
  "isFeatured",
  "trackShots",
  "isShared",
  "presetRounds",
] as const satisfies readonly (keyof Drill)[];

async function exportCanonicalDrillCatalog() {
  const rows = await db.select().from(drills)
    .where(inArray(drills.id, [...DRILL_TAG_CATALOG_IDS]))
    .orderBy(asc(drills.id));
  if (rows.length !== DRILL_TAG_CATALOG_IDS.size) {
    throw new Error(`Expected ${DRILL_TAG_CATALOG_IDS.size} canonical drills, found ${rows.length}`);
  }

  const canonicalRows = rows.filter((drill) => !drill.userId && !drill.isAiGenerated);
  if (canonicalRows.length !== rows.length) {
    throw new Error("A canonical drill ID is currently owned by a user or marked AI-generated");
  }

  const metrics = await db.select({
    drillId: drillMetrics.drillId,
    templateName: metricTemplates.name,
    templateLabel: metricTemplates.label,
    templateType: metricTemplates.type,
    templateUnit: metricTemplates.unit,
    templateFormula: metricTemplates.formula,
    templateFormulaInputs: metricTemplates.formulaInputs,
    templateCategory: metricTemplates.category,
    sortOrder: drillMetrics.sortOrder,
    isRequired: drillMetrics.isRequired,
  })
    .from(drillMetrics)
    .innerJoin(metricTemplates, eq(drillMetrics.metricTemplateId, metricTemplates.id))
    .where(inArray(drillMetrics.drillId, rows.map((drill) => drill.id)))
    .orderBy(asc(drillMetrics.drillId), asc(drillMetrics.sortOrder));

  const metricsByDrillId = new Map<string, typeof metrics>();
  for (const metric of metrics) {
    const bucket = metricsByDrillId.get(metric.drillId) ?? [];
    bucket.push(metric);
    metricsByDrillId.set(metric.drillId, bucket);
  }

  const packageData = {
    format: "playr1-drill-catalog",
    version: 1,
    drills: rows.map((drill) => ({
      sourceId: drill.id,
      fields: Object.fromEntries(drillFieldNames.map((field) => [field, drill[field]])),
      metrics: (metricsByDrillId.get(drill.id) ?? []).map((metric) => ({
        template: {
          name: metric.templateName,
          label: metric.templateLabel,
          type: metric.templateType,
          unit: metric.templateUnit,
          formula: metric.templateFormula,
          formulaInputs: metric.templateFormulaInputs,
          category: metric.templateCategory,
        },
        sortOrder: metric.sortOrder ?? 0,
        isRequired: metric.isRequired ?? false,
      })),
    })),
  };

  const outputPath = join(process.cwd(), "server/data/canonical-drill-catalog.json");
  const serialized = `${JSON.stringify(packageData, null, 2)}\n`;
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serialized, "utf8");

  const mediaReferenceCount = rows.reduce((count, drill) => count
    + Number(Boolean(drill.videoUrl))
    + Number(Boolean(drill.thumbnailUrl))
    + Number(Boolean(drill.pdfUrl)), 0);
  console.log(JSON.stringify({
    drillCount: rows.length,
    metricAssociationCount: metrics.length,
    mediaReferenceCount,
    packageBytes: Buffer.byteLength(serialized),
    output: "server/data/canonical-drill-catalog.json",
  }));
}

exportCanonicalDrillCatalog()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Failed to export the canonical drill catalog");
    process.exitCode = 1;
  })
  .finally(() => pool.end());
