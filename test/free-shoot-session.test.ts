import assert from "node:assert/strict";
import test from "node:test";
import {
  applyFreeShootShotBatch,
  buildFreeShootTrainingLogEntries,
  isValidFreeShootDuration,
  isValidFreeShootShotBatch,
  summarizeFreeShootShots,
  undoFreeShootShotBatch,
  type FreeShootShots,
} from "../client/src/lib/free-shoot-session";

test("shot batches require whole-number attempts at least as large as makes", () => {
  assert.equal(isValidFreeShootShotBatch(3, 5), true);
  assert.equal(isValidFreeShootShotBatch(0, 1), true);
  assert.equal(isValidFreeShootShotBatch(5, 5), true);
  assert.equal(isValidFreeShootShotBatch(6, 5), false);
  assert.equal(isValidFreeShootShotBatch(0, 0), false);
  assert.equal(isValidFreeShootShotBatch(-1, 2), false);
  assert.equal(isValidFreeShootShotBatch(1.5, 2), false);
});

test("adding and undoing a zone batch restores the previous totals", () => {
  const initial = { made: 2, attempted: 4 };
  const batch = { made: 3, attempted: 5 };
  const combined = applyFreeShootShotBatch(initial, batch);
  assert.deepEqual(combined, { made: 5, attempted: 9 });
  assert.deepEqual(undoFreeShootShotBatch(combined, batch), initial);
  assert.equal(undoFreeShootShotBatch(batch, batch), undefined);
});

test("session summary totals makes and attempts and calculates percentage", () => {
  const shots: FreeShootShots = {
    "corner-left": { made: 3, attempted: 5 },
    "free-throw": { made: 7, attempted: 10 },
  };
  assert.deepEqual(summarizeFreeShootShots(shots), {
    made: 10,
    attempted: 15,
    percentage: 67,
  });
  assert.deepEqual(summarizeFreeShootShots({}), { made: 0, attempted: 0, percentage: 0 });
});

test("duration accepts only whole minutes from 1 through 300", () => {
  assert.equal(isValidFreeShootDuration(1), true);
  assert.equal(isValidFreeShootDuration(300), true);
  assert.equal(isValidFreeShootDuration(0), false);
  assert.equal(isValidFreeShootDuration(301), false);
  assert.equal(isValidFreeShootDuration(12.5), false);
});

test("saved zone entries share a session and drill and record total duration once", () => {
  const shots: FreeShootShots = {
    "corner-left": { made: 3, attempted: 5 },
    "free-throw": { made: 7, attempted: 10 },
  };
  const entries = buildFreeShootTrainingLogEntries(shots, "shooting-drill", 24, "session-123");
  assert.deepEqual(entries, [
    {
      drillId: "shooting-drill",
      duration: 24,
      workoutSessionId: "session-123",
      shotLocation: "corner-left",
      shotsAttempted: 5,
      shotsMade: 3,
      metrics: [],
    },
    {
      drillId: "shooting-drill",
      duration: 0,
      workoutSessionId: "session-123",
      shotLocation: "free-throw",
      shotsAttempted: 10,
      shotsMade: 7,
      metrics: [],
    },
  ]);
});

test("save entries reject missing drill, empty sessions, and invalid totals", () => {
  assert.throws(() => buildFreeShootTrainingLogEntries({}, "drill", 20, "session"), /at least one/i);
  assert.throws(() => buildFreeShootTrainingLogEntries({ key: { made: 5, attempted: 4 } }, "drill", 20, "session"), /valid makes/i);
  assert.throws(() => buildFreeShootTrainingLogEntries({ key: { made: 1, attempted: 1 } }, "", 20, "session"), /choose the drill/i);
});
