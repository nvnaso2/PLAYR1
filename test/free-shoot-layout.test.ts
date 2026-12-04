import assert from "node:assert/strict";
import test from "node:test";
import { fitFreeShootCourt } from "../client/src/lib/free-shoot-layout";

test("Free Shoot court fits short viewports without changing its proportions", () => {
  const court = fitFreeShootCourt(360, 230);

  assert.ok(court.width <= 360);
  assert.ok(court.height <= 230);
  assert.ok(Math.abs(court.width / court.height - 500 / 470) < 0.001);
});

test("Free Shoot court fills tall phone width up to its maximum size", () => {
  const court = fitFreeShootCourt(390, 620);

  assert.deepEqual(court, { width: 390, height: 366.6 });
});

test("Free Shoot court handles zero-sized and invalid measurements", () => {
  assert.deepEqual(fitFreeShootCourt(0, 300), { width: 0, height: 0 });
  assert.deepEqual(fitFreeShootCourt(Number.NaN, 300), { width: 0, height: 0 });
});
