import assert from "node:assert/strict";
import test from "node:test";
import {
  clearWorkoutDraft,
  getWorkoutDraftSummary,
  normalizeWorkoutReturnTo,
  parseWorkoutDraft,
  readWorkoutDraft,
  saveWorkoutDraft,
  WORKOUT_DRAFT_CHANGE_EVENT,
  WORKOUT_DRAFT_KEY,
} from "../client/src/lib/workout-draft";

test("paused workout drafts restore tracking, mode, and elapsed progress", () => {
  const draft = parseWorkoutDraft(JSON.stringify({
    paused: true,
    workoutEntries: [
      { drillId: "drill-a" },
      { drillId: "drill-a" },
      { drillId: "drill-b" },
    ],
    workoutMode: "track",
    elapsedOffsetMs: 95_000,
    trackedEntryIndexes: [0, 1],
    selectedTrackRoundByDrill: { "drill-b": 2 },
    metricInputDrafts: { "1-makes": "7" },
    pendingProgramCompletion: { enrollmentId: "enrollment", programItemId: "item" },
    pendingCohortCheckIn: 4,
    activeWorkoutName: "Shooting workout",
  }));

  assert.ok(draft);
  assert.equal(draft.paused, true);
  assert.equal(draft.workoutStartTime, null);
  assert.equal(draft.elapsedOffsetMs, 95_000);
  assert.deepEqual(draft.trackedEntryIndexes, [0, 1]);
  assert.deepEqual(draft.selectedTrackRoundByDrill, { "drill-b": 2 });
  assert.deepEqual(draft.metricInputDrafts, { "1-makes": "7" });
  assert.deepEqual(draft.pendingProgramCompletion, { enrollmentId: "enrollment", programItemId: "item" });
  assert.equal(draft.pendingCohortCheckIn, 4);
  assert.equal(draft.returnTo, null);
  assert.deepEqual(getWorkoutDraftSummary(draft), {
    workoutName: "Shooting workout",
    mode: "track",
    completedCount: 1,
    totalCount: 2,
    elapsedMs: 95_000,
  });
});

test("paused workout drafts preserve only safe in-app return routes", () => {
  const draft = parseWorkoutDraft(JSON.stringify({
    paused: true,
    workoutEntries: [{ drillId: "drill-a" }],
    returnTo: "/hub?view=everyday",
  }));
  assert.equal(draft?.returnTo, "/hub?view=everyday");
  assert.equal(normalizeWorkoutReturnTo("//example.com/path"), null);
  assert.equal(normalizeWorkoutReturnTo("https://example.com/path"), null);
  assert.equal(normalizeWorkoutReturnTo("/courses/my-course/today"), "/courses/my-course/today");
});

test("completed-drill progress is restored for Quick Complete workouts", () => {
  const draft = parseWorkoutDraft(JSON.stringify({
    paused: true,
    workoutEntries: [{ drillId: "drill-a" }, { drillId: "drill-b" }],
    workoutMode: "complete",
    quickCompletedDrillIds: ["drill-b"],
    activeWorkoutName: "Open training session",
  }));

  assert.ok(draft);
  assert.deepEqual(getWorkoutDraftSummary(draft), {
    workoutName: "Open training session",
    mode: "complete",
    completedCount: 1,
    totalCount: 2,
    elapsedMs: 0,
  });
});

test("legacy active drafts still reopen as active workouts", () => {
  const draft = parseWorkoutDraft(JSON.stringify({
    workoutEntries: [{ drillId: "drill-a" }],
    workoutStartTime: 1_000,
    activeView: "workout",
  }), 4_000);

  assert.ok(draft);
  assert.equal(draft.paused, false);
  assert.equal(draft.workoutStartTime, 1_000);
  assert.equal(draft.workoutMode, "track");
  assert.equal(draft.elapsedOffsetMs, 0);
});

test("empty and malformed workout drafts are ignored", () => {
  assert.equal(parseWorkoutDraft("{"), null);
  assert.equal(parseWorkoutDraft(JSON.stringify({ workoutEntries: [] })), null);
});

test("paused Free Shoot drafts restore shot zones and summarize them in the workout dock", () => {
  const draft = parseWorkoutDraft(JSON.stringify({
    paused: true,
    workoutEntries: [],
    activeWorkoutName: "Free Shoot",
    elapsedOffsetMs: 83_000,
    freeShoot: {
      sessionDate: "2026-12-30",
      durationInput: "18",
      shots: {
        "corner-left": { made: 3, attempted: 5 },
        "free-throw": { made: 7, attempted: 10 },
      },
    },
  }));

  assert.ok(draft);
  assert.equal(draft.paused, true);
  assert.deepEqual(draft.freeShoot, {
    sessionDate: "2026-12-30",
    durationInput: "18",
    shots: {
      "corner-left": { made: 3, attempted: 5 },
      "free-throw": { made: 7, attempted: 10 },
    },
  });
  assert.deepEqual(getWorkoutDraftSummary(draft), {
    workoutName: "Free Shoot",
    mode: "track",
    completedCount: 2,
    totalCount: 2,
    elapsedMs: 83_000,
    freeShoot: { made: 10, attempted: 15, zones: 2 },
  });
});

test("saved paused drafts survive reload reads and explicit discard clears them", () => {
  const values = new Map<string, string>();
  const events: string[] = [];
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const fakeWindow = {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
    dispatchEvent: (event: Event) => {
      events.push(event.type);
      return true;
    },
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: fakeWindow });

  try {
    const draft = parseWorkoutDraft(JSON.stringify({
      paused: true,
      workoutEntries: [{ drillId: "drill-a" }],
      workoutMode: "complete",
      elapsedOffsetMs: 12_000,
    }));
    assert.ok(draft);
    assert.equal(saveWorkoutDraft(draft), true);
    assert.equal(values.has(WORKOUT_DRAFT_KEY), true);
    assert.equal(readWorkoutDraft()?.paused, true);
    assert.equal(clearWorkoutDraft(), true);
    assert.equal(readWorkoutDraft(), null);
    assert.deepEqual(events, [WORKOUT_DRAFT_CHANGE_EVENT, WORKOUT_DRAFT_CHANGE_EVENT]);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
