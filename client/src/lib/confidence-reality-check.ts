export const confidenceRealityQuestions = {
  q1: {
    question: "Do you struggle with confidence on the basketball court?",
    answers: [
      { id: "yes", label: "Yes", description: "I struggle with confidence on the court." },
      { id: "no", label: "No", description: "I generally feel confident on the court." },
    ],
  },
  q2: {
    question: "Be Honest with yourself: Have you put in the serious hours and deliberate practice to expect the ball to go in every time?",
    answers: [
      {
        id: "no",
        label: "No",
        description: "Truthfully, I play when I can, but I haven't put in consistent, disciplined shooting reps every week.",
      },
      {
        id: "yes",
        label: "Yes",
        description: "I’ve put in the reps, spent hundreds of hours in the gym, and knock down shots in empty gyms, but I still get in my head and lose it in the games.",
      },
    ],
  },
  q3: {
    question: "Where does your confidence break down the most?",
    answers: [
      {
        id: "pre-game-nerves",
        text: "Before games or big moments my stomach drops, I get nervous and feel stiff before taking a shot.",
        outcome: "pre-game-nerves",
      },
      {
        id: "external-factors",
        text: "I'm scared of making mistakes in front of my coach, getting benched or being judged by teammates or other people in the stands.",
        outcome: "external-factors",
      },
      {
        id: "outcome-obsession",
        text: "If I miss two shots in a row, my confidence falls apart and I start overthinking.",
        outcome: "outcome-obsession",
      },
    ],
  },
} as const;

export type ConfidenceRealityQuestionId = keyof typeof confidenceRealityQuestions;
export type ConfidenceRealityAnswerId =
  | (typeof confidenceRealityQuestions.q1.answers)[number]["id"]
  | (typeof confidenceRealityQuestions.q2.answers)[number]["id"]
  | (typeof confidenceRealityQuestions.q3.answers)[number]["id"];

export const confidenceRealityResults = {
  "develop-skills": {
    title: "Develop Your Skills",
    coreLesson:
      "You already mastered the hardest part of basketball. Now use your confidence as an advantage by developing elite skills to become unstoppable.",
    drills: [
      { title: "Jimmy Butler Drill" },
      { title: "10 Creative Layup Series" },
      { title: "Combo Move High Ball Screen Down Hill Attack 2 Dribble MR" },
    ],
  },
  "unearned-confidence": {
    title: "Keep Practicing",
    coreLesson: "Confidence is built from evidence. Keep putting in the reps and the confidence will slowly build.",
    drills: [
      {
        title: "Catch & Shoot 3's",
        description: "Build confidence with consistent catch-and-shoot reps from around the arc.",
      },
      {
        title: "Mid Range Pull-ups",
        description: "Build repeatable balance and rhythm on mid-range pull-ups.",
      },
      {
        title: "Masterclass Volume Shooting",
        description: "Build reliable shooting through focused, high-volume repetitions.",
      },
    ],
  },
  "pre-game-nerves": {
    title: "Pre-Game Nerves Protocol",
    coreLesson:
      "The best way I've found to eliminate pre-game nerves is to get a sweat going and a proper warm-up. Make sure your shot feels natural and your body is warm. Other tactics that work for me include listening to music and interacting with close teammates or friends before the game.",
    drills: [
      {
        title: "The Warmup",
        description: "Warm up your body and find a natural, comfortable shooting rhythm.",
      },
      {
        title: "Top of the Key 3's",
        description: "Get comfortable shooting threes from the top of the key.",
      },
      {
        title: "Conditioning Free Throws",
        description: "Practice free throws while your body is working and your heart rate is up.",
      },
    ],
  },
  "external-factors": {
    title: "External vs. Internal Thoughts",
    coreLesson:
      "In basketball, you have to separate apples from oranges. External things you can't control include how long you play, what coaches or other people think, and what the refs call on the court. Internal things you can control include how well you prepared, what you think of yourself, how you play, and how fun or loose your attitude is. I call it putting on the blinders. All that matters is what's happening in the bubble of the game.",
    drills: [
      {
        title: "1-2-3-5 Shooting Game",
        description: "Use a competitive shooting game to practice staying focused on your next shot.",
      },
      {
        title: "Dame Drill",
        description: "Practice game-like shooting reps while keeping your focus on execution.",
      },
      {
        title: "Ball Screen Drill #1",
        description: "Get game-speed reps out of a ball screen and focus on your decisions.",
      },
    ],
  },
  "outcome-obsession": {
    title: "Outcome Focused Shooting",
    coreLesson:
      "If given one shot for a game winner, I'd rather be 0 for 10 with my shot feeling great than 9/10 with my shot feeling like trash. In basketball, we can't make every shot, so to keep your confidence, focus on how your shot feels rather than the outcome. Judge each shot by its feel, rhythm, and shot selection, not just whether it went in. This helps build the mindset of keeping your focus on making the next shot.",
    drills: [
      {
        title: "Form Shots",
        description: "Build a consistent, comfortable shooting motion with close-range reps.",
      },
      {
        title: "Side Step 2nd Hash — Hold Follow-Through",
        description: "Shoot side-step threes from the second hash and hold your follow-through.",
      },
      {
        title: "Make X 3's in a Row",
        description: "Practice making the target number of threes consecutively.",
      },
      {
        title: "2 in a Row to Move On",
        description: "Make two shots in a row before advancing to the next spot.",
      },
    ],
  },
} as const;

export type ConfidenceRealityOutcome = keyof typeof confidenceRealityResults;

export function getConfidenceRealityNextQuestion(
  questionId: "q1" | "q2",
  answerId: string,
): "q2" | "q3" | null {
  if (
    questionId === "q1" &&
    answerId === "yes"
  ) {
    return "q2";
  }
  if (questionId === "q2" && answerId === "yes") return "q3";
  return null;
}

export function getConfidenceRealityOutcome(
  questionId: "q1" | "q2" | "q3",
  answerId: string,
): ConfidenceRealityOutcome | null {
  if (questionId === "q1" && answerId === "no") return "develop-skills";
  if (questionId === "q2" && answerId === "no") return "unearned-confidence";
  if (questionId === "q1") return null;
  if (questionId === "q2") return null;

  const answer = confidenceRealityQuestions.q3.answers.find((item) => item.id === answerId);
  return answer?.outcome ?? null;
}