import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  chooseCoachPWorkoutTarget,
  createCoachPProWorkoutPreview,
  createCoachPWorkoutIntake,
  fitCoachPWorkoutToRequestedDuration,
  getCoachPWorkoutBuilderPreferences,
  normalizeCoachPWorkoutAnswers,
  normalizeCoachPWorkoutResponse,
  recoverLegacyCoachPProWorkoutPreview,
  recommendCoachPWorkoutFocus,
} from "../server/coach-p-workouts";
import type { Drill } from "../shared/schema";
import { getWorkoutPreviewSummary } from "../client/src/lib/workout-preview-summary";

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

    assert.match(built.response, /goal to become a more consistent shooter/i);
    assert.match(built.response, /\*\*Form Shooting\*\* because it reinforces a repeatable close-range release/i);
    assert.match(built.response, /\*\*Touch Finishes\*\* because it builds touch and body control/i);
    assert.match(built.response, /This work develops shot-making and finishing at the rim as specific steps toward that goal/i);
    assert.doesNotMatch(built.response, /Pro Builder Custom Workout/);
    assert.match(built.workout.selectionRationale, /prioritizes your goal/i);
    assert.match(built.workout.selectionRationale, /4-year experience entry/);
    assert.equal(built.workout.name, "Shooting Development");
    assert.equal(built.workout.estimatedDuration, 21);
    assert.match(built.workout.purpose, /A 21-minute workout with 10 min shooting, 10 min finishing, 1 min ball handling\./);
    assert.equal(built.workout.purpose.split(/[.!?]+/).filter(Boolean).length, 2);
    assert.doesNotMatch(built.workout.purpose, /Build my next workout/i);
    assert.deepEqual(built.workout.drills.map((drill) => drill.durationMinutes), [5, 10, 1]);
    assert.match(built.workout.drills[0].coachingNotes, /Coach cue: Keep the release balanced\./);
    assert.equal(built.workout.drills[1].drillId, "finishing-touch");
    assert.equal(built.workout.drills[2].drillId, "ball-handling-basics");
    assert.equal(
      getWorkoutPreviewSummary(
        built.workout.estimatedDuration,
        built.workout.drills.flatMap((drill) => drill.coverDrill ? [drill.coverDrill] : []),
      ).duration,
      21,
    );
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
      workoutTarget: { kind: "skill", value: "Shooting", focus: "shooting" },
    });
    assert.notEqual(nextRequest.response, built.response);
    assert.match(nextRequest.response, /your shooting focus/i);
    assert.match(nextRequest.response, /\*\*Form Shooting\*\* because it/);
    assert.equal(nextRequest.workout.name, "Shooting Development");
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
    assert.match(built.response, /goal to make the team at your tryout/i);
    assert.match(built.response, /\*\*Mikan Drill\*\* because it/);
    assert.match(built.response, /\*\*Change of Pace\*\* because it/);
    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: builds touch and both-hand control/i);
    assert.match(built.workout.drills[1].coachingNotes, /Why it helps: trains a change of pace to help you create separation/i);
  });

  it("alternates between the player's goal and supported skill target", () => {
    const profile = {
      primaryGoal: "Make a team I'm trying out for",
      improvementFocus: "Shooting",
      skillRankings: {
        improveMost: "Shooting",
        worst: "Finishing",
        secondBest: "Ball Handling",
      },
    };
    const goalTarget = chooseCoachPWorkoutTarget(profile, 0);
    const skillTarget = chooseCoachPWorkoutTarget(profile, 1);

    assert.deepEqual(goalTarget, {
      kind: "goal",
      value: "Make a team I'm trying out for",
      focus: null,
    });
    assert.deepEqual(skillTarget, {
      kind: "skill",
      value: "Shooting",
      focus: "shooting",
    });

    const goalPreferences = getCoachPWorkoutBuilderPreferences(profile, goalTarget);
    assert.equal(goalPreferences.primaryGoal, profile.primaryGoal);
    assert.equal(goalPreferences.skillRankings?.improveMost, undefined);
    assert.equal(goalPreferences.skillRankings?.worst, undefined);

    const skillPreferences = getCoachPWorkoutBuilderPreferences(profile, skillTarget);
    assert.equal(skillPreferences.primaryGoal, null);
    assert.equal(skillPreferences.skillRankings?.improveMost, "shooting");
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

    assert.match(built.response, /\*\*2nd Hash\*\* because it removes the jump to isolate your release/i);
    assert.match(built.response, /\*\*Explosive Mikan Drill\*\* because it builds touch and both-hand control/i);
    assert.doesNotMatch(built.response, /scoring range|attacking the rim off the dribble/i);
    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: removes the jump to isolate your release/i);
    assert.match(built.workout.drills[1].coachingNotes, /Why it helps: builds touch and both-hand control/i);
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

    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: rehearses getting to a pull-up after a screen/i);
    assert.match(built.workout.drills[1].coachingNotes, /Why it helps: removes the jump to isolate your release/i);
    assert.match(built.response, /\*\*Ball Screen Drill #1\*\* because it rehearses getting to a pull-up/i);
    assert.match(built.response, /\*\*2nd Hash\*\* because it removes the jump to isolate your release/i);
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

    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: removes the jump to isolate your release/i);
    assert.match(built.workout.drills[1].coachingNotes, /Why it helps: uses makes and misses to adjust your distance/i);
    assert.match(built.response, /\*\*2nd Hash\*\* because it removes the jump/i);
    assert.match(built.response, /\*\*Find Your Range\*\* because it uses makes and misses to adjust your distance/i);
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

    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: links an attack dribble to a pull-up/i);
    assert.match(built.response, /\*\*Attack Dribble Quick Pound Stop MR\*\* because it links an attack dribble/i);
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

    assert.match(built.workout.drills[0].coachingNotes, /Why it helps: trains you to stop the dribble and set your feet/i);
    assert.match(built.workout.drills[1].coachingNotes, /Why it helps: links a dribble sequence to a pull-up/i);
    assert.match(built.response, /\*\*1-Dribble Set Shot\*\* because it trains you to stop the dribble/i);
    assert.match(built.response, /\*\*2 Dribble Pull Ups\*\* because it links a dribble sequence/i);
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
    for (const durationMinutes of [15, 20, 30, 45, 60, 75, 90, 120]) {
      assert.equal(normalizeCoachPWorkoutAnswers({
        durationMinutes,
        setting: "solo",
        primaryFocus: "shooting",
        secondaryFocuses: ["finishing", "footwork"],
      }).durationMinutes, durationMinutes);
    }
    for (const durationMinutes of [14, 121]) {
      assert.throws(() => normalizeCoachPWorkoutAnswers({
        durationMinutes,
        setting: "solo",
        primaryFocus: "shooting",
        secondaryFocuses: ["finishing", "footwork"],
      }), /valid workout duration/);
    }
    assert.deepEqual(
      createCoachPWorkoutIntake().questions.find((question) => question.id === "durationMinutes")?.options.map((option) => option.value),
      ["15", "20", "30", "45", "60", "75", "90", "120"],
    );
  });

  it("fits a workout to requested lengths using player-visible preset-round timing", () => {
    const durationCatalog = [
      {
        id: "shooting-form",
        title: "Form Shooting",
        category: "shooting",
        duration: 300,
        presetRounds: [{ metricValues: {} }, { metricValues: {} }],
        skillTags: ["shooting"],
        workoutTags: ["form"],
      },
      {
        id: "finishing-touch",
        title: "Touch Finishes",
        category: "finishing",
        duration: 600,
        presetRounds: [{ metricValues: {} }],
        skillTags: ["finishing"],
        workoutTags: ["touch"],
      },
      {
        id: "ball-handling",
        title: "Stationary Ball Control",
        category: "ball-handling",
        duration: 600,
        presetRounds: [{ metricValues: {} }],
        skillTags: ["ball-handling"],
        workoutTags: ["basics"],
      },
    ];
    const draft = {
      name: "Focused Workout",
      purpose: "A 45-minute workout with shooting and finishing.",
      selectionRationale: "The drills support the focus.",
      successMeasure: "Finish the workout.",
      estimatedDuration: 21,
      drills: [
        { drillId: "shooting-form", title: "Form Shooting", durationMinutes: 5, sets: 2, reps: 10, coachingNotes: "Build a repeatable release." },
        { drillId: "finishing-touch", title: "Touch Finishes", durationMinutes: 10, sets: 2, reps: 10, coachingNotes: "Develop controlled touch." },
        { drillId: "ball-handling", title: "Stationary Ball Control", durationMinutes: 1, sets: 2, reps: 10, coachingNotes: "Keep the handle controlled." },
      ],
    };

    for (const requestedMinutes of [30, 45, 60, 75, 90, 120, 15]) {
      const fitted = fitCoachPWorkoutToRequestedDuration(
        draft,
        durationCatalog,
        requestedMinutes,
        "shooting",
        ["finishing"],
      );
      assert.ok(
        Math.abs(fitted.estimatedDuration - requestedMinutes) <= 10,
        `${requestedMinutes}-minute request produced ${fitted.estimatedDuration} minutes`,
      );
      assert.equal(fitted.estimatedDuration, fitted.drills.reduce((total, drill) => {
        const catalogDrill = durationCatalog.find((candidate) => candidate.id === drill.drillId)!;
        const roundCount = Math.max(1, catalogDrill.presetRounds.length);
        return total + (catalogDrill.category === "ball-handling"
          ? roundCount
          : drill.durationMinutes * roundCount);
      }, 0));
      assert.ok(fitted.drills.some((drill) => drill.drillId === "shooting-form"));
      assert.ok(fitted.drills.some((drill) => drill.drillId === "finishing-touch"));
      assert.equal(fitted.purpose, `A ${fitted.estimatedDuration}-minute workout with shooting and finishing.`);
    }
  });

  it("rejects a workout that cannot fit without dropping the primary focus", () => {
    const catalog = [{
      id: "long-shooting",
      title: "Long Shooting Drill",
      category: "shooting",
      duration: 300,
      presetRounds: Array.from({ length: 30 }, () => ({ metricValues: {} })),
      skillTags: ["shooting"],
    }];
    const workout = {
      name: "Shooting Workout",
      purpose: "A 30-minute shooting workout.",
      selectionRationale: "This supports the shooting focus.",
      successMeasure: "Complete the drill.",
      estimatedDuration: 150,
      drills: [{
        drillId: "long-shooting",
        title: "Long Shooting Drill",
        durationMinutes: 5,
        sets: null,
        reps: null,
        coachingNotes: "Keep the release steady.",
      }],
    };
    assert.throws(
      () => fitCoachPWorkoutToRequestedDuration(
        workout,
        catalog,
        15,
        "shooting",
      ),
      /cannot fit the requested workout length/,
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