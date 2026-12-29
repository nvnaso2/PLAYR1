import test from "node:test";
import assert from "node:assert/strict";
import { getLockedCourseDays } from "../shared/course-access";
import { areCoursesAvailable, getCoursesUnavailableResponse } from "../shared/course-availability";
import { createCourseInterest } from "../shared/course-interest";
import { getTableConfig } from "drizzle-orm/pg-core";
import { courseInterests } from "../shared/schema";

test("Free course access keeps Day 1 available and locks later days", () => {
  assert.deepEqual(getLockedCourseDays(4, false), [2, 3, 4]);
  assert.deepEqual(getLockedCourseDays(1, false), []);
});

test("full course access leaves every course day available", () => {
  assert.deepEqual(getLockedCourseDays(4, true), []);
});

test("courses stay unavailable by default and turn on with the single launch setting", () => {
  const previous = process.env.COURSES_AVAILABLE;
  try {
    delete process.env.COURSES_AVAILABLE;
    assert.equal(areCoursesAvailable(), false);
    process.env.COURSES_AVAILABLE = "true";
    assert.equal(areCoursesAvailable(), true);
    assert.equal(areCoursesAvailable(" TRUE "), true);
    assert.equal(areCoursesAvailable("1"), false);
    assert.equal(areCoursesAvailable("false"), false);
  } finally {
    if (previous === undefined) delete process.env.COURSES_AVAILABLE;
    else process.env.COURSES_AVAILABLE = previous;
  }
});

test("course route and action guards return unavailable status until the launch setting is enabled", () => {
  assert.deepEqual(getCoursesUnavailableResponse(false), {
    status: 503,
    body: { message: "Courses are coming soon.", code: "COURSES_UNAVAILABLE" },
  });
  assert.equal(getCoursesUnavailableResponse(true), null);
});

test("course interest records one entry per player and course", async () => {
  const recorded = new Set<string>();
  const course = { id: "course-1", contentType: "course", isPublished: true, visibility: "public" };
  const saveInterest = (userId: string) => async () => {
    const key = `${userId}:${course.id}`;
    if (recorded.has(key)) return false;
    recorded.add(key);
    return true;
  };
  const first = await createCourseInterest({ available: false, userId: "player-1", course, record: saveInterest("player-1") });
  const duplicate = await createCourseInterest({ available: false, userId: "player-1", course, record: saveInterest("player-1") });
  const secondPlayer = await createCourseInterest({ available: false, userId: "player-2", course, record: saveInterest("player-2") });

  assert.deepEqual(first, { status: 201, body: { interested: true, created: true } });
  assert.deepEqual(duplicate, { status: 200, body: { interested: true, created: false } });
  assert.deepEqual(secondPlayer, { status: 201, body: { interested: true, created: true } });
  assert.equal(recorded.size, 2);
});

test("course interest cannot be submitted once courses are available or for non-public courses", async () => {
  let saved = false;
  const record = async () => { saved = true; return true; };
  const available = await createCourseInterest({
    available: true,
    userId: "player-1",
    course: { id: "course-1", contentType: "course", isPublished: true, visibility: "public" },
    record,
  });
  const hidden = await createCourseInterest({
    available: false,
    userId: "player-1",
    course: { id: "course-2", contentType: "course", isPublished: false, visibility: "public" },
    record,
  });

  assert.equal(available.status, 409);
  assert.equal(hidden.status, 404);
  assert.equal(saved, false);
});

test("course interest storage has a database uniqueness constraint per player and course", () => {
  const interestIndex = getTableConfig(courseInterests).indexes.find(
    (index) => index.config.name === "course_interests_user_program_uq",
  );
  assert.equal(interestIndex?.config.unique, true);
  assert.deepEqual(interestIndex?.config.columns.map((column) => column.name), ["user_id", "program_id"]);
});
