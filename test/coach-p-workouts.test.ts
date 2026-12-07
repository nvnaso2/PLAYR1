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
    });

    assert.match(built.response, /30-minute Pro Builder Custom Workout/);
    assert.match(built.response, /shooting development focus/);
    assert.match(built.workout.selectionRationale, /Shooting as an improvement priority/);
    assert.match(built.workout.selectionRationale, /4-year experience entry/);
    assert.equal(built.workout.estimatedDuration, 30);
    assert.match(built.workout.purpose, /30-minute session: 10 min shooting, 10 min finishing, 10 min ball handling/);
    assert.doesNotMatch(built.workout.purpose, /Build my next workout/i);
    assert.deepEqual(built.workout.drills.map((drill) => drill.durationMinutes), [10, 10, 10]);
    assert.match(built.workout.drills[0].coachingNotes, /Coach cue: Keep the release balanced\./);
    assert.equal(built.workout.drills[1].drillId, "finishing-touch");
    assert.equal(built.workout.drills[2].drillId, "ball-handling-basics");
    assert.equal(built.workout.drills[0].coverDrill?.drill.title, "Form Shooting");
    assert.match(built.workout.drills[0].coverDrill?.coachingNotes ?? "", /directly supports your shooting priority/i);
    assert.match(built.workout.drills[1].coverDrill?.coachingNotes ?? "", /builds finishing alongside your shooting priority/i);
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