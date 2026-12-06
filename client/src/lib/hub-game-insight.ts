import type { LeadMagnetId } from "@shared/lead-magnet-submissions";
import { leadMagnetAnalyticsCatalog } from "@/lib/lead-magnet-analytics-catalog";

export type HubGameInsightQuiz = {
  id: LeadMagnetId;
  title: string;
  question: string;
  answers: Array<{ id: string; label: string }>;
};

type HubGameInsightProfile = {
  primaryGoal?: string | null;
  currentSituation?: string | null;
  skillRankings?: Record<string, unknown> | null;
};

const FIRST_QUESTION_OVERRIDES: Partial<Record<LeadMagnetId, string>> = {
  "shooting-mechanics": "When your shot feels off or inconsistent, what do you notice most?",
  "footwork-open-shots": "Where do you want to create your shot?",
};

function normalizedProfile(profile: HubGameInsightProfile) {
  return [
    profile.primaryGoal,
    profile.currentSituation,
    ...Object.values(profile.skillRankings ?? {}),
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();
}

export function selectHubGameInsightQuiz(profile: HubGameInsightProfile): HubGameInsightQuiz {
  const context = normalizedProfile(profile);
  const quizId: LeadMagnetId = /\b(confidence|nervous|pressure|mental)\b/.test(context)
    ? "confidence-reality-check"
    : /\b(footwork|separation|off.ball|movement|catch.and.shoot)\b/.test(context)
      ? "footwork-open-shots"
      : /\b(game.speed|in.game|live.game|game.like|contested|defender|quick.release|shot.clock)\b/.test(context)
        ? "game-speed-shooting"
      : /\b(mechanics|form|release|balance|follow.through)\b/.test(context)
        ? "shooting-mechanics"
        : /\b(shooting|shooter|shoot|shot|scoring)\b/.test(context)
          ? "game-speed-shooting"
        : "shooting-mechanics";

  const definition = leadMagnetAnalyticsCatalog.find((quiz) => quiz.id === quizId);
  const firstQuestion = definition?.questions[0];
  if (!definition || !firstQuestion) {
    throw new Error(`Hub Game Insights quiz configuration is missing: ${quizId}`);
  }

  return {
    id: quizId,
    title: definition.title,
    question: FIRST_QUESTION_OVERRIDES[quizId] ?? firstQuestion.title,
    answers: firstQuestion.answers.slice(0, 3),
  };
}
