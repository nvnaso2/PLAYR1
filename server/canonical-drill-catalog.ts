import canonicalCatalogJson from "./data/canonical-drill-catalog.json";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import {
  drills,
  drillMetrics,
  insertDrillSchema,
  insertMetricTemplateSchema,
  metricTemplates,
  DRILL_CATEGORIES,
  DIFFICULTY_LEVELS,
  DRILL_REVIEW_STAGES,
  type Drill,
  type InsertMetricTemplate,
} from "@shared/schema";
import { DRILL_TAG_CATALOG_IDS } from "@shared/drill-tag-catalog";
import {
  planCanonicalDrillMetricSync,
  planCanonicalDrillSync,
  type CanonicalDrillMetric,
} from "./drill-catalog-sync-plan";

const canonicalDrillFieldNames = [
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

const canonicalDrillFieldsSchema = insertDrillSchema
  .pick(Object.fromEntries(canonicalDrillFieldNames.map((field) => [field, true])) as Record<typeof canonicalDrillFieldNames[number], true>)
  .extend({
    category: z.enum(DRILL_CATEGORIES),
    difficulty: z.enum(DIFFICULTY_LEVELS),
    tagReviewStage: z.enum(DRILL_REVIEW_STAGES),
  })
  .required();

const canonicalMetricTemplateSchema = insertMetricTemplateSchema
  .pick({
    name: true,
    label: true,
    type: true,
    unit: true,
    formula: true,
    formulaInputs: true,
    category: true,
  })
  .required();

const canonicalCatalogSchema = z.object({
  format: z.literal("playr1-drill-catalog"),
  version: z.literal(1),
  drills: z.array(z.object({
    sourceId: z.string().min(1),
    fields: canonicalDrillFieldsSchema,
    metrics: z.array(z.object({
      template: canonicalMetricTemplateSchema,
      sortOrder: z.number().int(),
      isRequired: z.boolean(),
    })),
  })),
});

const canonicalCatalog = canonicalCatalogSchema.parse(canonicalCatalogJson);
const canonicalIds = new Set(canonicalCatalog.drills.map((drill) => drill.sourceId));
if (
  canonicalCatalog.drills.length !== DRILL_TAG_CATALOG_IDS.size
  || canonicalIds.size !== canonicalCatalog.drills.length
  || [...DRILL_TAG_CATALOG_IDS].some((id) => !canonicalIds.has(id))
) {
  throw new Error("The committed drill seed must contain every canonical catalog ID exactly once");
}

export const CANONICAL_DRILL_SEED_COUNT = canonicalCatalog.drills.length;

function getDrillFields(drill: Drill) {
  return Object.fromEntries(canonicalDrillFieldNames.map((field) => [field, drill[field]])) as typeof canonicalCatalog.drills[number]["fields"];
}

function createMetricSignatureRows(rows: Array<{
  drillId: string;
  name: string;
  sortOrder: number | null;
  isRequired: boolean | null;
}>) {
  return rows.map((row) => ({
    drillId: row.drillId,
    templateName: row.name,
    sortOrder: row.sortOrder ?? 0,
    isRequired: row.isRequired ?? false,
  }));
}

export async function seedCanonicalDrillCatalog() {
  const canonicalIds = [...DRILL_TAG_CATALOG_IDS];
  await db.transaction(async (tx) => {
    // Serialize concurrent app-instance startups because the legacy metric
    // tables do not enforce uniqueness on template names or drill links.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('playr1-canonical-drill-catalog-seed'))`);

    const currentRows = await tx.select().from(drills).where(inArray(drills.id, canonicalIds));
    const drillPlan = planCanonicalDrillSync(
      canonicalCatalog.drills.map(({ sourceId, fields }) => ({ sourceId, fields })),
      currentRows.map((drill) => ({
        id: drill.id,
        title: drill.title,
        userId: drill.userId,
        isAiGenerated: drill.isAiGenerated,
        fields: getDrillFields(drill),
      })),
    );
    const conflicts = new Set(drillPlan.conflicts);

    for (const update of drillPlan.updates) {
      await tx.update(drills)
        .set(update.fields)
        .where(and(
          eq(drills.id, update.id),
          isNull(drills.userId),
          or(eq(drills.isAiGenerated, false), isNull(drills.isAiGenerated)),
        ));
    }
    for (const insert of drillPlan.inserts) {
      await tx.insert(drills).values({
        id: insert.id,
        ...insert.fields,
        userId: null,
        isAiGenerated: false,
      }).onConflictDoNothing({ target: drills.id });
    }

    const eligibleRows = await tx.select({ id: drills.id })
      .from(drills)
      .where(and(
        inArray(drills.id, canonicalIds),
        isNull(drills.userId),
        or(eq(drills.isAiGenerated, false), isNull(drills.isAiGenerated)),
      ));
    const eligibleIds = new Set(eligibleRows.map((row) => row.id));
    const eligibleCatalog = canonicalCatalog.drills.filter((drill) => eligibleIds.has(drill.sourceId));

    const templateSeedByName = new Map<string, InsertMetricTemplate>();
    for (const drill of eligibleCatalog) {
      for (const metric of drill.metrics) {
        templateSeedByName.set(metric.template.name, metric.template as InsertMetricTemplate);
      }
    }
    const currentTemplates = await tx.select().from(metricTemplates);
    const templateIds = new Map(currentTemplates.map((template) => [template.name, template.id]));
    for (const [name, template] of templateSeedByName) {
      if (templateIds.has(name)) continue;
      const [created] = await tx.insert(metricTemplates)
        .values(template as typeof metricTemplates.$inferInsert)
        .returning({ id: metricTemplates.id });
      templateIds.set(name, created.id);
    }

    const currentMetricRows = eligibleIds.size
      ? await tx.select({
          drillId: drillMetrics.drillId,
          name: metricTemplates.name,
          sortOrder: drillMetrics.sortOrder,
          isRequired: drillMetrics.isRequired,
        })
        .from(drillMetrics)
        .innerJoin(metricTemplates, eq(drillMetrics.metricTemplateId, metricTemplates.id))
        .where(inArray(drillMetrics.drillId, [...eligibleIds]))
        .orderBy(asc(drillMetrics.drillId), asc(drillMetrics.sortOrder))
      : [];
    const metricChanges = planCanonicalDrillMetricSync(
      eligibleCatalog.map(({ sourceId, metrics }) => ({ sourceId, metrics: metrics as CanonicalDrillMetric[] })),
      createMetricSignatureRows(currentMetricRows),
    );

    for (const change of metricChanges) {
      await tx.execute(sql`
        DELETE FROM drill_metrics AS dm
        USING drills AS d
        WHERE dm.drill_id = d.id
          AND dm.drill_id = ${change.drillId}
          AND d.user_id IS NULL
          AND COALESCE(d.is_ai_generated, false) = false
      `);
      const associations = change.metrics.map((metric) => {
        const metricTemplateId = templateIds.get(metric.template.name);
        if (!metricTemplateId) {
          throw new Error(`Canonical drill metric template "${metric.template.name}" was not available`);
        }
        return {
          drillId: change.drillId,
          metricTemplateId,
          sortOrder: metric.sortOrder,
          isRequired: metric.isRequired,
        };
      });
      if (associations.length) await tx.insert(drillMetrics).values(associations);
    }

    if (conflicts.size) {
      console.warn(`Skipped ${conflicts.size} canonical drill ID conflicts to preserve user-owned or AI-generated drills`);
    }
    if (drillPlan.updates.length || drillPlan.inserts.length || metricChanges.length) {
      console.log(
        `Canonical drill catalog reconciled (${drillPlan.inserts.length} added, `
        + `${drillPlan.updates.length} changed, ${metricChanges.length} metric sets updated)`,
      );
    } else {
      console.log(`Canonical drill catalog already current (${CANONICAL_DRILL_SEED_COUNT} drills)`);
    }
  });
}
