import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createCoachPProWorkoutPreview,
  createCoachPWorkoutIntake,
  normalizeCoachPWorkoutAnswers,
  normalizeCoachPWorkoutResponse,
  recoverLegacyCoachPProWorkoutPreview,
  recommendCoachPWorkoutFocus,
} from "../server/coach-p-workouts";
import type { Drill } from "../shared/schema";

const catalog = [
  { id: "drill-1", title: "Change of Pace" },
  { id: "drill-2", title: "Corner Threes" },
];

describe("Coach P workout contract", () => {
  it("recovers previously text-only Pro workout cards from saved conversation content", () => {
    const oldDrill = {
      id: "legacy-shooting",
      title: "Form Shooting",
      description: "Repeatable close-range shooting.",
      category: "shooting",
      difficulty: "intermediate",
      skillTags: ["shooting"],
      trackShots: false,
      diagramData: null,
      thumbnailUrl: null,
    } as unknown as Drill;
    const recovered = recoverLegacyCoachPProWorkoutPreview(
      [
        "I built a 5-minute workout around your shooting focus.",
        "",
        "# Shooting + Core Skills",
        "",
        "Purpose: 5-minute session: 5 min shooting.",
        "",
        "Why these drills: Your profile prioritized shooting.",
        "",
        "1. Form Shooting — 5 min — Keep your release balanced.",
        "",
        "Success measure: Finish all five minutes.",
      ].join("\n"),
      [oldDrill],
    );

    assert.equal(recovered?.response, "I built a 5-minute workout around your shooting focus.");
    assert.equal(recovered?.workout.drills[0].drillId, "legacy-shooting");
    assert.equal(recovered?.workout.drills[0].coverDrill?.drill.description, oldDrill.description);
  });

  it("builds a concise profile-based preview from Pro Builder catalog drills", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "shooting-form",
        title: "Form Shooting",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Repeatable close-range shooting.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["form"],
        presetRounds: [{ metricValues: {} }, { metricValues: {} }],
        tips: ["Keep the release balanced."],
      },
      {
        id: "finishing-touch",
        title: "Touch Finishes",
        category: "finishing",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Controlled finishes at the rim.",
        duration: 600,
        skillTags: ["finishing"],
        workoutTags: ["touch"],
        presetRounds: null,
      },
      {
        id: "ball-handling-basics",
        title: "Stationary Ball Control",
        category: "ball-handling",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Build control with both hands.",
        duration: 600,
        skillTags: ["ball-handling"],
        workoutTags: ["basics"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      primaryGoal: "Become a more consistent shooter",
      positions: ["Point Guard"],
      experienceYears: 4,
      sessionLengthMinutes: 30,
      variationKey: "request-1",
    });

    assert.match(built.response, /Form Shooting/);
    assert.match(built.response, /Touch Finishes|Stationary Ball Control/);
    assert.doesNotMatch(built.response, /Pro Builder Custom Workout/);
    assert.match(built.workout.selectionRationale, /Shooting as an improvement priority/);
    assert.match(built.workout.selectionRationale, /4-year experience entry/);
    assert.equal(built.workout.name, "Shooting Development");
    assert.equal(built.workout.estimatedDuration, 30);
    assert.match(built.workout.purpose, /A 30-minute workout with 10 min shooting, 10 min finishing, 10 min ball handling\./);
    assert.equal(built.workout.purpose.split(/[.!?]+/).filter(Boolean).length, 2);
    assert.doesNotMatch(built.workout.purpose, /Build my next workout/i);
    assert.deepEqual(built.workout.drills.map((drill) => drill.durationMinutes), [10, 10, 10]);
    assert.match(built.workout.drills[0].coachingNotes, /Coach cue: Keep the release balanced\./);
    assert.equal(built.workout.drills[1].drillId, "finishing-touch");
    assert.equal(built.workout.drills[2].drillId, "ball-handling-basics");
    assert.equal(built.workout.drills[0].coverDrill?.drill.title, "Form Shooting");
    assert.match(built.workout.drills[0].coverDrill?.coachingNotes ?? "", /directly supports your shooting priority/i);
    assert.match(built.workout.drills[1].coverDrill?.coachingNotes ?? "", /builds finishing alongside your shooting priority/i);

    const nextRequest = createCoachPProWorkoutPreview([
      {
        id: "shooting-form",
        title: "Form Shooting",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Repeatable close-range shooting.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["form"],
        presetRounds: [{ metricValues: {} }, { metricValues: {} }],
      },
      {
        id: "finishing-touch",
        title: "Touch Finishes",
        category: "finishing",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Controlled finishes at the rim.",
        duration: 600,
        skillTags: ["finishing"],
        workoutTags: ["touch"],
        presetRounds: null,
      },
      {
        id: "ball-handling-basics",
        title: "Stationary Ball Control",
        category: "ball-handling",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Build control with both hands.",
        duration: 600,
        skillTags: ["ball-handling"],
        workoutTags: ["basics"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      primaryGoal: "Become a more consistent shooter",
      positions: ["Point Guard"],
      variationKey: "request-2",
    });
    assert.notEqual(nextRequest.response, built.response);
  });

  it("names a tryout workout and adapts drill benefits to the player's role", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "guard-finish",
        title: "Mikan Drill",
        category: "finishing",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Perform a standard Mikan Drill for 20 layups, jumping off two feet on every rep and alternating hands.",
        duration: 300,
        skillTags: ["finishing"],
        workoutTags: ["touch"],
        presetRounds: null,
      },
      {
        id: "guard-handle",
        title: "Change of Pace",
        category: "ball-handling",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Create separation with a change of pace.",
        duration: 300,
        skillTags: ["ball-handling"],
        workoutTags: ["combo-moves"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Finishing",
      primaryGoal: "Make a team I'm trying out for",
      positions: ["Point Guard"],
      variationKey: "tryout",
    });

    assert.equal(built.workout.name, "Team Tryout Prep");
    assert.match(built.response, /make the team at your tryout/i);
    assert.match(built.response, /Mikan Drill/);
    assert.match(built.response, /Change of Pace/);
    assert.match(built.response, /builds touch and both-hand control through alternating close-range finishes/i);
    assert.match(built.response, /trains a change of pace to help you create separation/i);
  });

  it("keeps each explanation tied to the drill whose name it follows", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "2nd-hash",
        title: "2nd Hash",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Take 5 form shots without jumping from the 2nd hash",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["form"],
        presetRounds: null,
      },
      {
        id: "explosive-mikan",
        title: "Explosive Mikan Drill",
        category: "finishing",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Perform a standard Mikan Drill for 20 layups, jumping off two feet on every rep. Alternate hands under the rim.",
        duration: 300,
        skillTags: ["finishing"],
        workoutTags: ["touch"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      primaryGoal: "Make a team I'm trying out for",
      positions: ["Point Guard"],
      variationKey: "2nd-hash-and-mikan",
    });

    assert.match(built.response, /\*\*2nd Hash\*\* removes the jump to isolate your release, helping make your form more repeatable/i);
    assert.match(built.response, /\*\*Explosive Mikan Drill\*\* builds touch and both-hand control through alternating close-range finishes/i);
    assert.doesNotMatch(built.response, /scoring range|attacking the rim off the dribble/i);
  });

  it("describes a ball-screen drill from its cataloged action", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "ball-screen",
        title: "Ball Screen Drill #1",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Start from the wing beyond the 3-point line. Simulate a ball screen and choose a pull-up three, mid-range pull-up, or side-step mid-range shot.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["live"],
        presetRounds: null,
      },
      {
        id: "2nd-hash",
        title: "2nd Hash",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Take 5 form shots without jumping from the 2nd hash",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["form"],
        presetRounds: null,
      },
    ], {
      primaryGoal: "Improve shot selection",
      variationKey: "ball-screen",
    });

    assert.match(built.response, /\*\*Ball Screen Drill #1\*\* rehearses getting to a pull-up after a screen, so you practice creating a shot from a game-like action/i);
    assert.match(built.response, /\*\*2nd Hash\*\* removes the jump to isolate your release/i);
    assert.doesNotMatch(built.response, /follows its catalog cue|Start from the wing/);
  });

  it("distinguishes shot-form reps from range-finding reps", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "2nd-hash",
        title: "2nd Hash",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Take 5 form shots without jumping from the 2nd hash",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["form"],
        presetRounds: null,
      },
      {
        id: "find-your-range",
        title: "Find Your Range",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Take 30 shots from the first hash. Make two in a row from the same spot to step back; miss two in a row to step forward.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["range"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      primaryGoal: "Become a more consistent shooter",
      variationKey: "range-vs-form",
    });

    assert.match(built.response, /\*\*2nd Hash\*\* removes the jump to isolate your release/i);
    assert.match(built.response, /\*\*Find Your Range\*\* uses makes and misses to adjust your distance/i);
  });

  it("turns an attack-dribble pull-up drill into a specific shooting benefit", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "attack-dribble-pull-up",
        title: "Attack Dribble Quick Pound Stop MR",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Start just beyond the 3-point line with an attack dribble toward the elbow, then take one more quick dribble to set your feet into a pull-up jumper.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["live"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      variationKey: "attack-dribble-pull-up",
    });

    assert.match(built.response, /links an attack dribble to a pull-up, training you to stop and set your feet/i);
  });

  it("distinguishes foot-setting reps from off-the-dribble pull-ups", () => {
    const built = createCoachPProWorkoutPreview([
      {
        id: "one-dribble-set-shot",
        title: "1-Dribble Set Shot",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Start at the top of the key, take 1 dribble toward the elbow, stop and set your feet before shooting.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["balance"],
        presetRounds: null,
      },
      {
        id: "two-dribble-pull-ups",
        title: "2 Dribble Pull Ups",
        category: "shooting",
        difficulty: "intermediate",
        isAiGenerated: false,
        userId: null,
        description: "Start from the top of the key and attack toward the basket with a 2 dribble pull up for a close mid range shot.",
        duration: 300,
        skillTags: ["shooting"],
        workoutTags: ["shooting-drills"],
        presetRounds: null,
      },
    ], {
      improvementFocus: "Shooting",
      variationKey: "moving-shot-contrast",
    });

    assert.match(built.response, /trains you to stop the dribble and set your feet before shooting, building balance and a repeatable release/i);
    assert.match(built.response, /links a dribble sequence to a pull-up, helping you create a shot off the bounce/i);
  });

  it("prioritizes a profile-based focus in the workout clarification flow", () => {
    assert.equal(recommendCoachPWorkoutFocus(["Shooting is the main assessment bottleneck"]), "shooting");
    assert.equal(recommendCoachPWorkoutFocus(["Ball Handling", "Shooting"]), "ball-handling");
    assert.equal(recommendCoachPWorkoutFocus(["Decision-making", "Passing"]), "decision-making");
    const intake = createCoachPWorkoutIntake({
      intro: "I reviewed your recent sessions.",
      recommendedFocus: "shooting",
    });
    const focusQuestion = intake.questions.find((question) => question.id === "primaryFocus");
    assert.equal(intake.intro, "I reviewed your recent sessions.");
    assert.equal(intake.questions[0].id, "primaryFocus");
    assert.match(focusQuestion?.question ?? "", /Shooting and shot-making/);
    assert.equal(focusQuestion?.options[0].value, "shooting");
  });

  it("normalizes the required workout intake and rejects invalid combinations", () => {
    assert.deepEqual(normalizeCoachPWorkoutAnswers({
      durationMinutes: "45",
      setting: "partner",
      primaryFocus: "shooting",
      secondaryFocuses: ["finishing", "footwork"],
    }), {
      durationMinutes: 45,
      setting: "partner",
      primaryFocus: "shooting",
      secondaryFocuses: ["finishing", "footwork"],
    });
    assert.throws(
      () => normalizeCoachPWorkoutAnswers({
        durationMinutes: 30,
        setting: "solo",
        primaryFocus: "shooting",
        secondaryFocuses: ["shooting", "footwork"],
      }),
      /two different secondary focuses/,
    );
  });

  it("normalizes a catalog-backed workout and preserves order and guidance", () => {
    const result = normalizeCoachPWorkoutResponse(JSON.stringify({
      response: "This session targets your first-step scoring.",
      workout: {
        title: "First-Step Scoring",
        description: "Build a sharper attack.",
        selectionRationale: "These drills connect the first step to a balanced finish.",
        durationMinutes: 35,
        success: "Finish at least 7 of 10 attacks with balance.",
        drills: [
          { id: "drill-2", duration: 12, sets: 3, reps: 8, notes: "Land balanced." },
          { drillId: "drill-1", durationMinutes: 18, reps: 10, coachingNotes: "Change speed after the read." },
        ],
      },
    }), catalog);

    assert.equal(result.workout?.name, "First-Step Scoring");
    assert.equal(result.workout?.selectionRationale, "These drills connect the first step to a balanced finish.");
    assert.deepEqual(result.workout?.drills.map((drill) => drill.drillId), ["drill-2", "drill-1"]);
    assert.equal(result.workout?.drills[0].title, "Corner Threes");
    assert.equal(result.workout?.drills[0].sets, 3);
    assert.equal(result.workout?.drills[1].reps, 10);
  });

  it("supports one focused clarification without creating a workout", () => {
    const result = normalizeCoachPWorkoutResponse({
      response: "I can build this around your shooting goal.",
      followUpQuestion: "How much time do you have for this session?",
      workout: null,
    }, catalog);

    assert.equal(result.workout, null);
    assert.equal(result.followUpQuestion, "How much time do you have for this session?");
  });

  it("rejects empty, malformed, and unavailable-drill output", () => {
    assert.throws(
      () => normalizeCoachPWorkoutResponse("", catalog),
      /empty workout output/,
    );
    assert.throws(
      () => normalizeCoachPWorkoutResponse("not json", catalog),
      /malformed workout output/,
    );
    assert.throws(
      () => normalizeCoachPWorkoutResponse({
        response: "Here is your plan.",
        workout: {
          name: "Invalid",
          purpose: "Test",
          successMeasure: "Test",
          drills: [{ drillId: "not-in-catalog", durationMinutes: 10 }],
        },
      }, catalog),
      /unavailable drill/,
    );
  });
});