export const gameSpeedShootingQuestions = {
  q1: {
    title: "Which condition makes it hardest for you to perform in the 4th quarter?",
    answers: [
      {
        id: "fatigue",
        label: "My legs get heavy late in the game and I struggle with my conditioning and energy to perform.",
      },
      {
        id: "simulation",
        label: "The defense gets intense, causing me to rush and miss difficult shots I haven't practiced enough.",
      },
      {
        id: "pressure",
        label: "The pressure increases, causing me to stiffen up or overthink the situation and the shots I take.",
      },
    ],
  },
  q2: {
    title: "In what environment do you perform worst when shooting?",
    answers: [
      { id: "fatigue", label: "When I'm tired or fatigued." },
      { id: "simulation", label: "Taking game-like reps while moving instead of simple, stationary reps." },
      { id: "pressure", label: "Under high pressure or when taking pressure shots." },
    ],
  },
  q3: {
    title: "What is the biggest gap between your training sessions and real 5v5 games?",
    answers: [
      {
        id: "fatigue",
        label: "Intensity: My workouts involve too much standing around and resting between makes compared to a real game's pace.",
      },
      {
        id: "simulation",
        label: "Footwork & drill diversity: In workouts, I shoot simple, basic shots. In games, I have to shoot while dribbling downhill or coming off screens.",
      },
      {
        id: "pressure",
        label: "Accountability: In workouts, missing has zero consequences. In games, every miss feels costly and carries a lot of weight.",
      },
    ],
  },
} as const;

export type GameSpeedQuestionId = keyof typeof gameSpeedShootingQuestions;
export type GameSpeedCategory = "fatigue" | "simulation" | "pressure";
export type GameSpeedAnswers = Partial<Record<GameSpeedQuestionId, GameSpeedCategory>>;

export const gameSpeedCategoryResults = {
  fatigue: {
    title: "Fatigue Shooting",
    summary: "You struggle the most with shooting under fatigue. Here are drills to train your shot quality when your legs are no longer fresh.",
  },
  simulation: {
    title: "Game Situation Shooting",
    summary: "Your practice needs to replicate the footwork and speed of shots you take in 5v5 situations.",
  },
  pressure: {
    title: "Pressure Shooting",
    summary: "Practice drills shooting under game pressure so you can keep your focus and mechanics intact in the 4th quarter.",
  },
  mixed: {
    title: "All Around Shooting",
    summary: "Your answers point to wanting to work on a little bit of everything. Below is 1 drill each to work on pressure, conditioning, and game like shots.",
  },
} as const;

export type GameSpeedOutcome = keyof typeof gameSpeedCategoryResults;

export const gameSpeedOutcomeDrills: Record<
  GameSpeedCategory,
  Array<{ title: string; focus: string }>
> = {
  fatigue: [
    {
      title: "17's w/ Mid Range Pullups",
      focus: "Keep your mid-range shot consistent while working through fatigue.",
    },
    {
      title: "Star Drill",
      focus: "Maintain shot quality while moving through a higher-work-rate drill.",
    },
    {
      title: "Corner to Corner 3's",
      focus: "Practice repeatable corner threes while moving and working at game pace.",
    },
  ],
  simulation: [
    {
      title: "Off Ball Shooting",
      focus: "Rehearse the footwork and timing of catch-and-shoot chances in 5v5.",
    },
    {
      title: "Transition 3's",
      focus: "Practice getting into a three-point shot while moving in transition.",
    },
    {
      title: "Combo Move High Ball Screen Down Hill Attack 2 Dribble MR",
      focus: "Rehearse a downhill ball-screen attack and pull-up in a game-like sequence.",
    },
  ],
  pressure: [
    {
      title: "2 In a Row to Move on",
      focus: "Use a make-to-advance target to practice shooting with a clear consequence.",
    },
    {
      title: "1-2-3-5 Score Shooting Game",
      focus: "Turn pressure shots into a scored game with a target to reach.",
    },
    {
      title: "Set Goal Streak Shooting",
      focus: "Set a make-streak goal and keep the result accountable throughout the drill.",
    },
    {
      title: "Make ___ FT's to Leave",
      focus: "Practice free throws with a clear make target before ending the drill.",
    },
  ],
};

export const gameSpeedDrillBank: Record<
  GameSpeedCategory,
  Record<GameSpeedQuestionId, { title: string; focus: string }>
> = {
  fatigue: {
    q1: {
      title: "Baseline to Baseline 3's",
      focus: "Build conditioning while keeping your shooting mechanics consistent after the sprint.",
    },
    q2: {
      title: "Star Drill",
      focus: "Practice making shots while moving through a higher-work-rate drill.",
    },
    q3: {
      title: "17's into MR Pullups",
      focus: "Reduce standing and resting; work on pull-ups while carrying fatigue.",
    },
  },
  simulation: {
    q1: {
      title: "Transition 3's Top of Key",
      focus: "Rehearse a moving, game-like shot rather than a stationary warm-up three.",
    },
    q2: {
      title: "Curl 3's - Flare 3's",
      focus: "Build repetitions on shots created by movement and changing routes.",
    },
    q3: {
      title: "Combo Move High Ball Screen Down Hill Attack 2 Dribble MR & Pop 3",
      focus: "Add the dribble attack, screen read, and pull-up or pop shot that practice is missing.",
    },
  },
  pressure: {
    q1: {
      title: "2 In a Row to Move on",
      focus: "Use a make-to-advance target to practice shooting with a clear consequence.",
    },
    q2: {
      title: "1-2-3-5 Score Shooting Game",
      focus: "Turn pressure shots into a scored game with a target to reach.",
    },
    q3: {
      title: "Set Goal Streak Shooting",
      focus: "Set a make-streak goal and keep the result accountable throughout the drill.",
    },
  },
};

export function getGameSpeedShootingResult(answers: GameSpeedAnswers) {
  const questionIds = Object.keys(gameSpeedShootingQuestions) as GameSpeedQuestionId[];
  const counts: Record<GameSpeedCategory, number> = {
    fatigue: 0,
    simulation: 0,
    pressure: 0,
  };

  for (const questionId of questionIds) {
    const answer = answers[questionId];
    if (!answer) return null;
    counts[answer] += 1;
  }

  const outcome: GameSpeedOutcome =
    counts.fatigue === 1 && counts.simulation === 1 && counts.pressure === 1
      ? "mixed"
      : counts.fatigue > 1
        ? "fatigue"
        : counts.simulation > 1
          ? "simulation"
          : "pressure";

  const drills = outcome === "mixed"
    ? questionIds.map((questionId) => {
        const category = answers[questionId]!;
        return {
          questionId,
          category,
          categoryTitle: gameSpeedCategoryResults[category].title,
          ...gameSpeedDrillBank[category][questionId],
        };
      })
    : gameSpeedOutcomeDrills[outcome].map((drill) => ({
        ...drill,
        category: outcome,
        categoryTitle: gameSpeedCategoryResults[outcome].title,
      }));

  return { outcome, counts, drills };
}