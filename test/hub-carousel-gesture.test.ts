import assert from "node:assert/strict";
import test from "node:test";
import { getHubCarouselSwipeDirection } from "../client/src/lib/hub-carousel-gesture";

test("Hub carousel recognizes deliberate horizontal swipes", () => {
  assert.equal(getHubCarouselSwipeDirection({ x: 200, y: 100 }, { x: 130, y: 108 }), "next");
  assert.equal(getHubCarouselSwipeDirection({ x: 130, y: 100 }, { x: 200, y: 108 }), "previous");
});

test("Hub carousel ignores taps and mostly vertical gestures", () => {
  assert.equal(getHubCarouselSwipeDirection({ x: 200, y: 100 }, { x: 175, y: 104 }), null);
  assert.equal(getHubCarouselSwipeDirection({ x: 200, y: 100 }, { x: 230, y: 160 }), null);
});
