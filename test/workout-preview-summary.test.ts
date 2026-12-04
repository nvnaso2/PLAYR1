import assert from "node:assert/strict";
import test from "node:test";
import { getWorkoutPreviewSummary } from "../client/src/lib/workout-preview-summary";

test("workout preview totals planned time, shots, and reps", () => {
  const summary = getWorkoutPreviewSummary(null, [
    { defaultDuration: 8, defaultSets: 2, defaultReps: 12, drill: { trackShots: true } },
    { defaultDuration: 5, defaultSets: 3, defaultReps: 4, drill: { trackShots: false } },
    { defaultDuration: 2, defaultReps: 0, drill: { trackShots: true } },
  ]);

  assert.deepEqual(summary, { drillCount: 3, duration: 15, shots: 24, reps: 12 });
});

test("workout preview prefers the saved duration and omits unavailable totals", () => {
  const summary = getWorkoutPreviewSummary(20, [
    { defaultDuration: 8, defaultReps: null, drill: { trackShots: true } },
  ]);

  assert.deepEqual(summary, { drillCount: 1, duration: 20, shots: null, reps: null });
});
