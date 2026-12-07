import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS } from "../server/coach-p-game-plan";

describe("Coach P five-point game plan prompt", () => {
  it("requires an evidence-based ledger and a fallback when stats are missing", () => {
    assert.match(COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS, /recent game logs/);
    assert.match(COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS, /3–4 line \+5 ledger/);
    assert.match(COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS, /do not fabricate one/);
    assert.match(COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS, /AVAILABLE DRILLS/);
    assert.match(COACH_P_FIVE_POINT_GAME_PLAN_INSTRUCTIONS, /Log your next game in PLAYR1/);
  });
});
