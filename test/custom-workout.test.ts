import test from "node:test";
import assert from "node:assert/strict";
import {
  canTransitionCustomWorkoutRequest,
  getCohortWorkoutEditDisposition,
  hasUniqueDrillIds,
  isAssignableCohortDrill,
  isPlayr1CatalogDrill,
  isValidDrillVariation,
} from "../server/custom-workout";

test("custom workout request lifecycle only permits forward transitions", () => {
  assert.equal(canTransitionCustomWorkoutRequest("submitted", "in_progress"), true);
  assert.equal(canTransitionCustomWorkoutRequest("submitted", "declined"), true);
  assert.equal(canTransitionCustomWorkoutRequest("in_progress", "assigned"), false);
  assert.equal(canTransitionCustomWorkoutRequest("assigned", "completed"), true);
  assert.equal(canTransitionCustomWorkoutRequest("completed", "submitted"), false);
  assert.equal(canTransitionCustomWorkoutRequest("declined", "assigned"), false);
});

test("editing a completed cohort workout creates a new assignment version", () => {
  assert.equal(getCohortWorkoutEditDisposition("assigned"), "replace-assignment");
  assert.equal(getCohortWorkoutEditDisposition("completed"), "create-follow-up");
  assert.equal(getCohortWorkoutEditDisposition("declined"), "not-editable");
});

test("custom workout assignments only accept PLAYR1 catalog drills", () => {
  assert.equal(isPlayr1CatalogDrill({ userId: null, isAiGenerated: false } as any), true);
  assert.equal(isPlayr1CatalogDrill({ userId: null, isAiGenerated: null } as any), true);
  assert.equal(isPlayr1CatalogDrill({ userId: "player-1", isAiGenerated: false } as any), false);
  assert.equal(isPlayr1CatalogDrill({ userId: null, isAiGenerated: true } as any), false);
  assert.equal(isPlayr1CatalogDrill(undefined), false);
});

test("cohort assignments allow catalog, shared, and coach-owned drills only", () => {
  assert.equal(isAssignableCohortDrill({ userId: null, isAiGenerated: false } as any, "coach-1"), true);
  assert.equal(isAssignableCohortDrill({ userId: "coach-1", isShared: false } as any, "coach-1"), true);
  assert.equal(isAssignableCohortDrill({ userId: "player-2", isShared: true } as any, "coach-1"), true);
  assert.equal(isAssignableCohortDrill({ userId: "player-2", isShared: false } as any, "coach-1"), false);
  assert.equal(isAssignableCohortDrill(undefined, "coach-1"), false);
});

test("cohort workout variations must belong to the selected drill", () => {
  const drill = {
    drillVariations: [{ id: "makes-20" }, { id: "makes-40" }],
  } as any;
  assert.equal(isValidDrillVariation(drill), true);
  assert.equal(isValidDrillVariation(drill, "makes-20"), true);
  assert.equal(isValidDrillVariation(drill, "another-drill-variation"), false);
  assert.equal(isValidDrillVariation(undefined, "makes-20"), false);
});

test("custom workout builders reject duplicate drills while preserving selected order", () => {
  assert.equal(hasUniqueDrillIds(["drill-a", "drill-b", "drill-c"]), true);
  assert.equal(hasUniqueDrillIds(["drill-a", "drill-a"]), false);
});