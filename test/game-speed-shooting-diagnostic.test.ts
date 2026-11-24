import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  gameSpeedCategoryResults,
  gameSpeedOutcomeDrills,
  gameSpeedShootingQuestions,
  getGameSpeedShootingResult,
} from "../client/src/lib/game-speed-shooting-diagnostic";

describe("game-speed shooting diagnostic", () => {
  it("returns the selected category's requested drills when it wins all answers", () => {
    const result = getGameSpeedShootingResult({
      q1: "fatigue",
      q2: "fatigue",
      q3: "fatigue",
    });

    assert.equal(result?.outcome, "fatigue");
    assert.deepEqual(result?.counts, { fatigue: 3, simulation: 0, pressure: 0 });
    assert.deepEqual(result?.drills.map((drill) => drill.title), gameSpeedOutcomeDrills.fatigue.map((drill) => drill.title));
    assert.equal(result?.drills.length, 3);
  });

  it("keeps each answer's drill when the player has one of each conversion leak", () => {
    const result = getGameSpeedShootingResult({
      q1: "fatigue",
      q2: "simulation",
      q3: "pressure",
    });

    assert.equal(result?.outcome, "mixed");
    assert.deepEqual(
      result?.drills.map((drill) => drill.category),
      ["fatigue", "simulation", "pressure"],
    );
    assert.equal(result?.drills.length, 3);
    assert.equal(gameSpeedCategoryResults.mixed.title, "All Around Shooting");
    assert.equal(
      gameSpeedCategoryResults.mixed.summary,
      "Your answers point to wanting to work on a little bit of everything. Below is 1 drill each to work on pressure, conditioning, and game like shots.",
    );
  });

  it("uses the most frequent category for two-to-one answer splits", () => {
    const result = getGameSpeedShootingResult({
      q1: "simulation",
      q2: "pressure",
      q3: "simulation",
    });

    assert.equal(result?.outcome, "simulation");
    assert.deepEqual(result?.counts, { fatigue: 0, simulation: 2, pressure: 1 });
    assert.deepEqual(result?.drills.map((drill) => drill.title), gameSpeedOutcomeDrills.simulation.map((drill) => drill.title));
  });

  it("uses the pressure result's original drills plus free throws to leave", () => {
    const result = getGameSpeedShootingResult({
      q1: "pressure",
      q2: "pressure",
      q3: "pressure",
    });
    assert.equal(result?.outcome, "pressure");
    assert.equal(result?.drills.length, 4);
    assert.ok(result?.drills.some((drill) => drill.title === "Make ___ FT's to Leave"));
  });

  it("uses the requested game-speed question and result copy", () => {
    assert.equal(gameSpeedShootingQuestions.q1.title, "Which condition makes it hardest for you to perform in the 4th quarter?");
    assert.equal(
      gameSpeedShootingQuestions.q1.answers[0].label,
      "My legs get heavy late in the game and I struggle with my conditioning and energy to perform.",
    );
    assert.equal(gameSpeedCategoryResults.fatigue.title, "Fatigue Shooting");
    assert.equal(gameSpeedCategoryResults.simulation.title, "Game Situation Shooting");
    assert.equal(gameSpeedCategoryResults.pressure.title, "Pressure Shooting");
  });

  it("defines the three questions with three answer choices each and rejects incomplete answers", () => {
    assert.equal(Object.keys(gameSpeedShootingQuestions).length, 3);
    for (const question of Object.values(gameSpeedShootingQuestions)) {
      assert.equal(question.answers.length, 3);
    }
    assert.equal(getGameSpeedShootingResult({ q1: "fatigue", q2: "simulation" }), null);
  });
});