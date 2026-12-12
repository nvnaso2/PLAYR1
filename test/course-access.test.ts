import test from "node:test";
import assert from "node:assert/strict";
import { getLockedCourseDays } from "../shared/course-access";

test("Free course access keeps Day 1 available and locks later days", () => {
  assert.deepEqual(getLockedCourseDays(4, false), [2, 3, 4]);
  assert.deepEqual(getLockedCourseDays(1, false), []);
});

test("full course access leaves every course day available", () => {
  assert.deepEqual(getLockedCourseDays(4, true), []);
});
