import assert from "node:assert/strict";
import test from "node:test";
import { CHALLENGE_CATEGORIES, CHALLENGE_METRICS } from "@shared/schema";

test("personal challenges expose only the requested categories", () => {
  assert.deepEqual(CHALLENGE_CATEGORIES, ["shooting", "finishing", "ball-handling"]);
});

test("personal challenges expose only the requested metrics", () => {
  assert.deepEqual(CHALLENGE_METRICS, ["makes", "dribbles", "shots", "time"]);
});
