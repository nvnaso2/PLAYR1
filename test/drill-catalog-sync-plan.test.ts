import assert from "node:assert/strict";
import test from "node:test";
import { planCanonicalDrillSync } from "../server/drill-catalog-sync-plan";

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
