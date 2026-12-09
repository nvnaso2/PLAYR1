import { CalendarDays, Dumbbell, History, UserRound, Zap } from "lucide-react";

export const STARTER_PROMPTS = [
  {
    label: "Build my next workout",
    prompt: "Build my next workout",
    icon: Dumbbell,
    workoutBuilder: true,
  },
  {
    label: "Add 5ppg to my next game",
    prompt: "Add 5ppg to my next game",
    icon: Zap,
  },
  {
    label: "Help Me Get More Playing Time",
    prompt: "Help Me Get More Playing Time",
    icon: UserRound,
  },
  {
    label: "Review my last training session",
    prompt: "Review my last training session",
    icon: History,
  },
  {
    label: "Prepare for my next game",
    prompt: "Prepare for my next game",
    icon: CalendarDays,
  },
];

export type StarterPromptTheme = "orange" | "glass";
export type VisibleStarterPrompt = (typeof STARTER_PROMPTS)[number] & { theme: StarterPromptTheme };

let currentStarterPromptPair: VisibleStarterPrompt[] = [];

function randomIndex(length: number, random: () => number): number {
  return Math.min(length - 1, Math.max(0, Math.floor(random() * length)));
}

export function getCurrentStarterPrompts(): VisibleStarterPrompt[] {
  return currentStarterPromptPair.slice();
}

export function getNextStarterPromptPair(
  previousPair: readonly VisibleStarterPrompt[],
  random: () => number = Math.random,
): VisibleStarterPrompt[] {
  if (previousPair.length !== 2 || previousPair[0].label === previousPair[1].label) {
    const orangeIndex = randomIndex(STARTER_PROMPTS.length, random);
    const whiteCandidates = STARTER_PROMPTS.filter((_, index) => index !== orangeIndex);
    return [
      { ...STARTER_PROMPTS[orangeIndex], theme: "orange" },
      { ...whiteCandidates[randomIndex(whiteCandidates.length, random)], theme: "glass" },
    ];
  }

  const replacedSlot = randomIndex(previousPair.length, random);
  const visibleLabels = new Set(previousPair.map((prompt) => prompt.label));
  const replacementCandidates = STARTER_PROMPTS.filter((prompt) => !visibleLabels.has(prompt.label));
  return previousPair.map((prompt, index) =>
    index === replacedSlot
      ? {
          ...replacementCandidates[randomIndex(replacementCandidates.length, random)],
          theme: prompt.theme,
        }
      : prompt,
  );
}

export function getNextStarterPrompts(random: () => number = Math.random): VisibleStarterPrompt[] {
  currentStarterPromptPair = getNextStarterPromptPair(currentStarterPromptPair, random);
  return getCurrentStarterPrompts();
}

currentStarterPromptPair = getNextStarterPromptPair([], Math.random);
