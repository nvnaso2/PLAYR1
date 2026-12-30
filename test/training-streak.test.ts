import assert from "node:assert/strict";
import test from "node:test";
import { calculateTrainingStreak } from "../shared/training-streak";

test("backfilling a missing day extends the existing current streak", () => {
  assert.deepEqual(
    calculateTrainingStreak([
      "2026-12-27",
      "2026-12-28",
      "2026-12-30",
      "2026-12-29",
    ]),
    {
      currentStreak: 4,
      longestStreak: 4,
      lastCompletedDate: "2026-12-30",
    },
  );
});

test("a historical workout does not extend a current streak across another gap", () => {
  assert.deepEqual(
    calculateTrainingStreak(["2026-12-27", "2026-12-29", "2026-12-30"]),
    {
      currentStreak: 2,
      longestStreak: 2,
      lastCompletedDate: "2026-12-30",
    },
  );
});

test("streak dates are unique, validated, and preserve the prior record", () => {
  assert.deepEqual(
    calculateTrainingStreak(
      ["2026-12-30", "2026-12-30", "not-a-date", "2026-02-30"],
      8,
    ),
    {
      currentStreak: 1,
      longestStreak: 8,
      lastCompletedDate: "2026-12-30",
    },
  );
});
