import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { DRILL_TAG_CATALOG_IDS } from "../shared/drill-tag-catalog";
import {
  planCanonicalDrillMetricSync,
  planCanonicalDrillSync,
} from "../server/drill-catalog-sync-plan";

test("committed seed contains every canonical drill with catalog fields and metrics", () => {
  const packagePath = join(process.cwd(), "server/data/canonical-drill-catalog.json");
  const packageData = JSON.parse(readFileSync(packagePath, "utf8"));
  const packageIds = packageData.drills.map((drill: { sourceId: string }) => drill.sourceId);

  assert.equal(packageData.format, "playr1-drill-catalog");
  assert.equal(packageData.version, 1);
  assert.equal(packageIds.length, 164);
  assert.equal(new Set(packageIds).size, 164);
  assert.deepEqual(new Set(packageIds), DRILL_TAG_CATALOG_IDS);
  assert.equal(
    packageData.drills.reduce((count: number, drill: any) => count + drill.metrics.length, 0),
    314,
  );
  assert.ok(packageData.drills.every((drill: any) =>
    ["title", "description", "category", "difficulty", "skillTags", "workoutTags",
      "tagsReviewed", "tagReviewStage", "tagReviewNeeds", "drillVariations",
      "variationOfDrillId", "videoLibraryId", "pdfLibraryId", "videoUrl",
      "thumbnailUrl", "diagramData", "pdfUrl", "duration", "equipment", "tips",
      "isFeatured", "trackShots", "isShared", "presetRounds"]
      .every((field) => Object.hasOwn(drill.fields, field))
      && Array.isArray(drill.metrics)
      && drill.metrics.every((metric: any) =>
        ["name", "label", "type", "unit", "formula", "formulaInputs", "category"]
          .every((field) => Object.hasOwn(metric.template, field))
        && Number.isInteger(metric.sortOrder)
        && typeof metric.isRequired === "boolean",
      ),
  ));
  const mediaReferences = packageData.drills.flatMap((drill: any) =>
    [drill.fields.videoUrl, drill.fields.thumbnailUrl, drill.fields.pdfUrl].filter(Boolean),
  );
  assert.equal(mediaReferences.length, 59);
  assert.ok(mediaReferences.every((url: string) => url.startsWith("/objects/")));
});

test("canonical drill sync updates exact IDs and inserts missing rows with their source IDs", () => {
  const plan = planCanonicalDrillSync(
    [
      { sourceId: "canonical-1", fields: { title: "Updated title" } },
      { sourceId: "canonical-2", fields: { title: "Existing title in Replit" } },
    ],
    [
      { id: "canonical-1", title: "Old title", userId: null, isAiGenerated: false },
      { id: "legacy-row", title: "Existing title in Replit", userId: null, isAiGenerated: false },
    ],
  );

  assert.deepEqual(plan.updates, [{ id: "canonical-1", fields: { title: "Updated title" } }]);
  assert.deepEqual(plan.inserts, [{ id: "canonical-2", fields: { title: "Existing title in Replit" } }]);
  assert.deepEqual(plan.conflicts, []);
});

test("canonical sync never overwrites user-owned or generated rows with a colliding ID", () => {
  const plan = planCanonicalDrillSync(
    [{ sourceId: "collision", fields: { title: "Canonical drill" } }],
    [{ id: "collision", title: "Personal drill", userId: "player-1", isAiGenerated: false }],
  );

  assert.deepEqual(plan.updates, []);
  assert.deepEqual(plan.inserts, []);
  assert.deepEqual(plan.conflicts, ["Canonical drill"]);
});

test("canonical sync produces no drill updates when source fields are unchanged", () => {
  const fields = { title: "Unchanged canonical drill", description: "Same content" };
  const plan = planCanonicalDrillSync(
    [{ sourceId: "canonical-1", fields }],
    [{
      id: "canonical-1",
      title: fields.title,
      userId: null,
      isAiGenerated: false,
      fields,
    }],
  );

  assert.deepEqual(plan, { updates: [], inserts: [], conflicts: [] });
});

test("canonical sync treats AI-generated ID collisions as conflicts", () => {
  const plan = planCanonicalDrillSync(
    [{ sourceId: "collision", fields: { title: "Canonical drill" } }],
    [{ id: "collision", title: "Generated drill", userId: null, isAiGenerated: true }],
  );

  assert.deepEqual(plan.updates, []);
  assert.deepEqual(plan.inserts, []);
  assert.deepEqual(plan.conflicts, ["Canonical drill"]);
});

test("canonical metric sync skips equal associations and plans changed associations", () => {
  const sourceItems = [{
    sourceId: "canonical-1",
    metrics: [{
      template: {
        name: "shots-made",
        label: "Shots Made",
        type: "number",
        unit: "shots",
        formula: null,
        formulaInputs: null,
        category: null,
      },
      sortOrder: 0,
      isRequired: true,
    }],
  }];
  const current = [{
    drillId: "canonical-1",
    templateName: "shots-made",
    sortOrder: 0,
    isRequired: true,
  }];

  assert.deepEqual(planCanonicalDrillMetricSync(sourceItems, current), []);
  assert.deepEqual(
    planCanonicalDrillMetricSync(sourceItems, [{ ...current[0], isRequired: false }]),
    [{ drillId: "canonical-1", metrics: sourceItems[0].metrics }],
  );
});
