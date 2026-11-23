import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  footworkFollowUpQuestions,
  footworkResults,
  footworkShotSources,
  getFootworkOutcome,
} from "../client/src/lib/footwork-open-shots-diagnostic";

describe("footwork open shots diagnostic", () => {
  it("starts with the same on-ball/off-ball choices for every player", () => {
    assert.deepEqual(
      footworkShotSources.map((source) => source.id),
      ["on-ball", "off-ball"],
    );
  });

  it("maps all six final answers to their intended drill groups", () => {
    const answers = Object.entries(footworkFollowUpQuestions).flatMap(([source, question]) =>
      question.answers.map((answer) => {
        const outcome = getFootworkOutcome(source as keyof typeof footworkFollowUpQuestions, answer.id);
        assert.equal(outcome, answer.outcome);
        return outcome;
      }),
    );

    assert.equal(answers.length, 6);
    assert.equal(new Set(answers).size, 6);
    assert.equal(Object.keys(footworkResults).length, 6);
    for (const outcome of answers) {
      assert.ok(outcome);
      assert.ok(footworkResults[outcome].title.length > 0);
      assert.ok(footworkResults[outcome].drills.length > 0);
    }
  });

  it("uses the requested drills for each footwork result", () => {
    assert.deepEqual(footworkResults["step-back-side-step"].drills, [
      "Side Step",
      "Step Back",
      "Quick 1 Dribble 3's",
    ]);
    assert.deepEqual(footworkResults["attack-off-dribble"].drills, [
      "Quick 1 Dribbles",
      "1 Dribble Pull Up",
      "Attack Dribble Quick Pound Stop MR",
      "Attack Dribble Quick Pound Stop 3PT",
    ]);
    assert.deepEqual(footworkResults["jab-return"].drills, [
      "Jab Return",
      "Triple Threat Jab and Attack MR",
    ]);
    assert.deepEqual(footworkResults.corner.drills, [
      "Duncan Robinson Drill",
      "Transition 3's",
      "Corner to Corner 3's",
    ]);
    assert.deepEqual(footworkResults.wings.drills, [
      "Wing Curls",
      "Off Screen Momentum",
      "Off Ball Shooting",
      "Split Action Shooting",
    ]);
  });

  it("returns no result for an unknown follow-up answer", () => {
    assert.equal(getFootworkOutcome("on-ball", "unknown-answer"), null);
  });
});