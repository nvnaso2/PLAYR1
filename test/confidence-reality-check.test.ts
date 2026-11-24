import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  confidenceRealityQuestions,
  confidenceRealityResults,
  getConfidenceRealityNextQuestion,
  getConfidenceRealityOutcome,
} from "../client/src/lib/confidence-reality-check";

describe("confidence reality check", () => {
  it("uses the requested reps question and concise yes answer", () => {
    assert.equal(
      confidenceRealityQuestions.q2.question,
      "Be Honest with yourself: Have you put in the serious hours and deliberate practice to expect the ball to go in every time?",
    );
    const yesAnswer = confidenceRealityQuestions.q2.answers.find((answer) => answer.id === "yes");
    assert.equal(yesAnswer?.label, "Yes");
    assert.equal(
      yesAnswer?.description,
      "I’ve put in the reps, spent hundreds of hours in the gym, and knock down shots in empty gyms, but I still get in my head and lose it in the games.",
    );
  });

  it("keeps the first yes/no answer as self-reflection, not a route decision", () => {
    assert.deepEqual(
      confidenceRealityQuestions.q1.answers.map((answer) => answer.id),
      ["yes", "no"],
    );
    assert.equal(getConfidenceRealityNextQuestion("q1", "yes"), "q2");
    assert.equal(getConfidenceRealityNextQuestion("q1", "no"), "q2");
    assert.equal(getConfidenceRealityOutcome("q2", "yes"), null);
    assert.equal(getConfidenceRealityOutcome("q2", "no"), "unearned-confidence");
  });

  it("maps the confidence leak answers to their three targeted results", () => {
    const outcomes = confidenceRealityQuestions.q3.answers.map((answer) => {
      const outcome = getConfidenceRealityOutcome("q3", answer.id);
      assert.equal(outcome, answer.outcome);
      return outcome;
    });

    assert.deepEqual(outcomes, ["pre-game-nerves", "external-factors", "outcome-obsession"]);
    assert.equal(Object.keys(confidenceRealityResults).length, 4);
    for (const result of Object.values(confidenceRealityResults)) {
      assert.ok(result.title.length > 0);
      assert.ok(result.coreLesson.length > 0);
      assert.ok(result.drills.length > 0);
    }
  });

  it("uses the requested keep-practicing result and shooting drills", () => {
    const result = confidenceRealityResults["unearned-confidence"];
    assert.equal(result.title, "Keep Practicing");
    assert.equal(result.coreLesson, "Confidence is built from evidence. Keep putting in the reps and the confidence will slowly build.");
    assert.deepEqual(result.drills.map((drill) => drill.title), [
      "Catch & Shoot 3's",
      "Mid Range Pull-ups",
      "Masterclass Volume Shooting",
    ]);
  });

  it("uses the requested pre-game nerves recommendations", () => {
    const result = confidenceRealityResults["pre-game-nerves"];
    assert.equal(result.title, "Pre-Game Nerves Protocol");
    assert.ok(result.coreLesson.includes("get a sweat going and a proper warm-up"));
    assert.deepEqual(result.drills.map((drill) => drill.title), [
      "The Warmup",
      "Top of the Key 3's",
      "Conditioning Free Throws",
    ]);
  });

  it("uses the requested focus copy and recommendations for the three yes outcomes", () => {
    assert.deepEqual(confidenceRealityResults["external-factors"].drills.map((drill) => drill.title), [
      "1-2-3-5 Shooting Game",
      "Dame Drill",
      "Ball Screen Drill #1",
    ]);
    assert.ok(confidenceRealityResults["external-factors"].coreLesson.includes("separate apples from oranges"));

    const outcomeFocus = confidenceRealityResults["outcome-obsession"];
    assert.equal(outcomeFocus.title, "Outcome Focused Shooting");
    assert.ok(outcomeFocus.coreLesson.includes("focus on how your shot feels rather than the outcome"));
    assert.deepEqual(outcomeFocus.drills.map((drill) => drill.title), [
      "Form Shots",
      "Side Step 2nd Hash — Hold Follow-Through",
      "Make X 3's in a Row",
      "2 in a Row to Move On",
    ]);
  });

  it("returns no result for an unknown final answer", () => {
    assert.equal(getConfidenceRealityOutcome("q3", "unknown-answer"), null);
  });
});