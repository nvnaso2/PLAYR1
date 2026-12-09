import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COACH_P_NEXT_GAME_PREP_INSTRUCTIONS } from "../server/coach-p-next-game-prep";

describe("Coach P next-game preparation", () => {
  it("uses the saved schedule and explicit fallbacks without inventing details", () => {
    assert.match(COACH_P_NEXT_GAME_PREP_INSTRUCTIONS, /Use the NEXT_GAME record/);
    assert.match(COACH_P_NEXT_GAME_PREP_INSTRUCTIONS, /evening-game assumption/);
    assert.match(COACH_P_NEXT_GAME_PREP_INSTRUCTIONS, /scheduled opponent name alone is not scouting evidence/);
    assert.match(COACH_P_NEXT_GAME_PREP_INSTRUCTIONS, /First 3 Minutes/);
  });

  it("requires the complete countdown and role-specific game plan", () => {
    for (const phrase of [
      "exactly three measurable goals",
      "five-minute visualization",
      "3–4 hours before tip",
      "exactly four concise plans",
      "HALFTIME CHECK",
      "Cue Word",
      "After the game, log it in PLAYR1 so we can grade it together.",
    ]) {
      assert.ok(COACH_P_NEXT_GAME_PREP_INSTRUCTIONS.includes(phrase), `Missing: ${phrase}`);
    }
  });
});
