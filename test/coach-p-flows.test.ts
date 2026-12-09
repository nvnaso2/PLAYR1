import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifyCoachPQuestion,
  getActiveCoachPFlow,
  getCoachPStarterFlow,
  isCoachPFivePointGamePrompt,
  isCoachPPlayingTimePrompt,
  isCoachPProfileWorkoutPrompt,
} from "../server/coach-p-flows";
import { COACH_P_PLAYING_TIME_INSTRUCTIONS } from "../server/coach-p-playing-time";

describe("Coach P starter flows", () => {
  it("routes the initial prompts to their intended flow", () => {
    assert.equal(getCoachPStarterFlow("Find my biggest opportunity"), "opportunity");
    assert.equal(getCoachPStarterFlow("Build my next workout"), "workout");
    assert.equal(getCoachPStarterFlow("Review my last training session"), "training-review");
    assert.equal(getCoachPStarterFlow("Prepare for my next game"), "game-prep");
    assert.equal(getCoachPStarterFlow("Help Me Get More Playing Time"), "playing-time");
  });

  it("identifies only the Build my next workout prompt for direct profile-based building", () => {
    assert.equal(isCoachPProfileWorkoutPrompt("Build my next workout"), true);
    assert.equal(isCoachPProfileWorkoutPrompt("  BUILD MY NEXT WORKOUT! "), true);
    assert.equal(isCoachPProfileWorkoutPrompt("Build a shooting workout"), false);
  });

  it("identifies the Add 5ppg starter without matching unrelated game questions", () => {
    assert.equal(isCoachPFivePointGamePrompt("Add 5ppg to my next game"), true);
    assert.equal(isCoachPFivePointGamePrompt(" ADD 5PPG TO MY NEXT GAME! "), true);
    assert.equal(isCoachPFivePointGamePrompt("How do I score five more points?"), false);
  });

  it("identifies only the Help Me Get More Playing Time starter", () => {
    assert.equal(isCoachPPlayingTimePrompt("Help Me Get More Playing Time"), true);
    assert.equal(isCoachPPlayingTimePrompt("  HELP ME GET MORE PLAYING TIME! "), true);
    assert.equal(isCoachPPlayingTimePrompt("How can I earn more minutes?"), false);
  });

  it("keeps the playing-time flow active only while Coach P is waiting for clarification", () => {
    const start = "Help Me Get More Playing Time";
    assert.deepEqual(getActiveCoachPFlow(start, []), { type: "playing-time" });
    assert.deepEqual(getActiveCoachPFlow(start, ["What role does your coach ask you to play?"]), {
      type: "playing-time",
    });
    assert.equal(getActiveCoachPFlow(start, ["Here is your 14-day trust plan."]), null);
  });

  it("keeps the playing-time prompt grounded in player evidence and required plan sections", () => {
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /Never infer starting status, coach opinions/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /at most 2 short bullets/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /exactly 3 simple priorities total/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /15–20 minute skill block/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /Why it helps your role/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /do not repeat the drill's description or instructions/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /no “Bold drill title:” label/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /The Conversation/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /exactly one action, in one sentence/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /if you give me more minutes/i);
    assert.match(COACH_P_PLAYING_TIME_INSTRUCTIONS, /If the player's age is under 14/i);
  });

  it("classifies freeform opportunity and session-review requests before generic profile or training routes", () => {
    assert.equal(classifyCoachPQuestion("What is my biggest opportunity to improve?"), "opportunity");
    assert.equal(classifyCoachPQuestion("Review my training session from last week"), "training-review");
  });

  it("routes quiz-result questions to player-profile context", () => {
    assert.equal(classifyCoachPQuestion("What were my lead magnet quiz results?"), "profile");
    assert.equal(classifyCoachPQuestion("Can you refer to my shooting diagnostic?"), "profile");
    assert.equal(classifyCoachPQuestion("What were my results?"), "profile");
  });

  it("advances opportunity discovery through two clarifications, then ends the guided flow", () => {
    const start = "Find my biggest opportunity";
    assert.deepEqual(getActiveCoachPFlow(start, []), { type: "opportunity", clarificationPhase: 0 });
    assert.deepEqual(getActiveCoachPFlow(start, ["What role do you play most often?"]), {
      type: "opportunity",
      clarificationPhase: 1,
    });
    assert.deepEqual(getActiveCoachPFlow(start, ["Question one?", "Question two?"]), {
      type: "opportunity",
      clarificationPhase: 2,
    });
    assert.equal(getActiveCoachPFlow(start, ["Question one?", "Question two?", "Your biggest opportunity is..."]), null);
  });

  it("keeps session review active only while Coach P is waiting for clarification", () => {
    const start = "Review my last training session";
    assert.deepEqual(getActiveCoachPFlow(start, []), { type: "training-review" });
    assert.deepEqual(getActiveCoachPFlow(start, ["Which week do you mean?"]), { type: "training-review" });
    assert.equal(getActiveCoachPFlow(start, ["Here are your takeaways."]), null);
  });
});