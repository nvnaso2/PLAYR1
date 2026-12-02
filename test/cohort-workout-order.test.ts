import assert from "node:assert/strict";
import test from "node:test";
import {
  sortCohortWorkoutsByDay,
  sortCohortWorkoutsByWeekAndDay,
  sortPracticeDays,
} from "../client/src/lib/cohort-workout-order";

test("practice days are ordered through the calendar week, not selection order", () => {
  assert.deepEqual(
    sortPracticeDays(["Friday", "Monday", "Wednesday"]),
    ["Monday", "Wednesday", "Friday"],
  );
});

test("cohort workouts follow saved practice days before creation time", () => {
  const assignments = [
    { workoutId: "friday", cohortDay: "Friday", createdAt: "2026-12-01T08:00:00.000Z" },
    { workoutId: "monday", cohortDay: "Monday", createdAt: "2026-12-01T09:00:00.000Z" },
    { workoutId: "wednesday", cohortDay: "Wednesday", createdAt: "2026-12-01T07:00:00.000Z" },
  ];

  assert.deepEqual(
    sortCohortWorkoutsByDay(assignments, ["Friday", "Monday", "Wednesday"]).map((item) => item.workoutId),
    ["monday", "wednesday", "friday"],
  );
});

test("unscheduled cohort workouts remain after scheduled days in creation order", () => {
  const assignments = [
    { workoutId: "later", cohortDay: null, createdAt: "2026-12-03T00:00:00.000Z" },
    { workoutId: "wednesday", cohortDay: "Wednesday", createdAt: "2026-12-02T00:00:00.000Z" },
    { workoutId: "earlier", cohortDay: null, createdAt: "2026-12-01T00:00:00.000Z" },
  ];

  assert.deepEqual(
    sortCohortWorkoutsByDay(assignments, ["Wednesday"]).map((item) => item.workoutId),
    ["wednesday", "earlier", "later"],
  );
});

test("cohort workouts sort by week and then weekday schedule order", () => {
  const assignments = [
    { workoutId: "week-3-tuesday", cohortWeek: 3, cohortDay: "Tuesday", createdAt: "2026-12-01T08:00:00.000Z" },
    { workoutId: "week-4-wednesday", cohortWeek: 4, cohortDay: "Wednesday", createdAt: "2026-12-02T08:00:00.000Z" },
    { workoutId: "week-4-monday", cohortWeek: 4, cohortDay: "Monday", createdAt: "2026-12-03T08:00:00.000Z" },
    { workoutId: "unscheduled", cohortWeek: null, cohortDay: null, createdAt: "2026-12-04T08:00:00.000Z" },
  ];

  assert.deepEqual(
    sortCohortWorkoutsByWeekAndDay(assignments, ["Tuesday", "Monday", "Wednesday"]).map((item) => item.workoutId),
    ["week-3-tuesday", "week-4-monday", "week-4-wednesday", "unscheduled"],
  );
});
