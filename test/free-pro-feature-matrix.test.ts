import assert from "node:assert/strict";
import test from "node:test";
import { FREE_PRO_FEATURE_MATRIX } from "@shared/free-pro-feature-matrix";

const byId = (id: string) => FREE_PRO_FEATURE_MATRIX.find((row) => row.id === id);

test("the comparison shows numeric free limits and the corresponding Pro access", () => {
  assert.deepEqual(
    { free: byId("coach-p")?.free, pro: byId("coach-p")?.pro },
    { free: "3", pro: "Unlimited" },
  );
  assert.deepEqual(
    { free: byId("saved-workouts")?.free, pro: byId("saved-workouts")?.pro },
    { free: "3", pro: "Unlimited" },
  );
});

test("courses, coaching, projects, and cohort exceptions match the access audit", () => {
  assert.deepEqual(
    { free: byId("courses")?.free, pro: byId("courses")?.pro },
    { free: "Preview + Day 1", pro: "Full" },
  );
  assert.equal(byId("journal")?.free, true);
  assert.equal(byId("journal-coach-p")?.free, false);
  assert.equal(byId("journal-coach-p")?.pro, true);
  assert.equal(byId("project-builder")?.free, true);
  assert.equal(byId("project-coaching")?.free, false);
  assert.equal(byId("project-coaching")?.pro, true);
  assert.deepEqual(
    { free: byId("custom-workouts")?.free, pro: byId("custom-workouts")?.pro },
    { free: "Cohort", pro: "Pro / Cohort" },
  );
});

test("the offer does not present the Hub's unverified custom-workout card as an entitlement", () => {
  assert.equal(
    FREE_PRO_FEATURE_MATRIX.some((row) => /Hub custom-workout card/i.test(row.feature)),
    false,
  );
});
