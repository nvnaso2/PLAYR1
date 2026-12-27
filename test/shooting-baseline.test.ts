import test from "node:test";
import assert from "node:assert/strict";
import {
  getShootingBaselineDrillKey,
  getShootingBaselineOption,
  SHOOTING_BASELINE_OPTIONS,
} from "../shared/shooting-baseline";

test("shooting baseline variants configure the intended attempts", () => {
  assert.deepEqual(
    SHOOTING_BASELINE_OPTIONS.map(({ id, threes, midrange, freeThrows }) => ({ id, threes, midrange, freeThrows })),
    [
      { id: "full", threes: 100, midrange: 40, freeThrows: 25 },
      { id: "standard", threes: 50, midrange: 40, freeThrows: 25 },
      { id: "quick", threes: 50, midrange: 20, freeThrows: 15 },
    ],
  );
});

test("baseline drill names map to the matching shot groups", () => {
  assert.equal(getShootingBaselineDrillKey("Catch & Shoot 3's"), "threes");
  assert.equal(getShootingBaselineDrillKey("Mid Range Pull-ups"), "midrange");
  assert.equal(getShootingBaselineDrillKey("Free Throws"), "freeThrows");
  assert.equal(getShootingBaselineDrillKey("Pressure Free Throws"), null);
});

test("unknown baseline variants safely use Balanced targets", () => {
  assert.equal(getShootingBaselineOption("invalid").id, "standard");
});
