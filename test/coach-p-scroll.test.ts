import assert from "node:assert/strict";
import test from "node:test";
import { isAtCoachPLatest } from "../client/src/lib/coach-p-scroll";

test("Coach P keeps following streamed replies while the player is near the latest message", () => {
  assert.equal(isAtCoachPLatest({ scrollHeight: 1200, scrollTop: 700, clientHeight: 420 }), true);
  assert.equal(isAtCoachPLatest({ scrollHeight: 1200, scrollTop: 660, clientHeight: 420 }), false);
});

test("Coach P can use a custom latest-message threshold", () => {
  assert.equal(
    isAtCoachPLatest({ scrollHeight: 1200, scrollTop: 650, clientHeight: 420 }, 140),
    true,
  );
});
