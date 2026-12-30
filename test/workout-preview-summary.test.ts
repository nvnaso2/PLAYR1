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
    {
      defaultDuration: 8,
      defaultReps: null,
      drill: {
        trackShots: true,
        presetRounds: [
          { shotLocation: "corner-left", metricValues: {} },
          { shotLocation: "corner-right", metricValues: {} },
          { shotLocation: "top-of-key", metricValues: {} },
        ],
      },
    },
  ]);

  assert.deepEqual(summary, { drillCount: 1, duration: 20, shots: null, reps: null });
});

test("workout preview does not multiply saved drill minutes by preset rounds", () => {
  const rounds = Array.from({ length: 5 }, (_, index) => ({
    shotLocation: `location-${index}`,
    metricValues: {},
  }));
  const summary = getWorkoutPreviewSummary(42, [
    { defaultDuration: 10, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 8, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 7, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 6, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 5, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 4, drill: { category: "shooting", presetRounds: rounds } },
  ]);

  assert.equal(summary.duration, 42);
});

test("workout preview sums drill durations once when no workout total is saved", () => {
  const rounds = Array.from({ length: 3 }, (_, index) => ({
    shotLocation: `location-${index}`,
    metricValues: {},
  }));
  const summary = getWorkoutPreviewSummary(null, [
    { defaultDuration: 7, drill: { category: "shooting", presetRounds: rounds } },
    { defaultDuration: 5, drill: { category: "shooting", presetRounds: rounds } },
  ]);

  assert.equal(summary.duration, 12);
});

test("ball-handling workout cards count each handle drill as one estimated minute", () => {
  const summary = getWorkoutPreviewSummary(35, [
    { defaultDuration: 15, defaultReps: 30, drill: { category: "ball-handling", duration: 900 } },
    {
      defaultDuration: 8,
      defaultReps: 12,
      drill: {
        category: "shooting",
        duration: 480,
        trackShots: true,
        presetRounds: Array.from({ length: 5 }, (_, index) => ({
          shotLocation: `location-${index}`,
          metricValues: {},
        })),
      },
    },
  ]);

  assert.equal(summary.duration, 9);
});
