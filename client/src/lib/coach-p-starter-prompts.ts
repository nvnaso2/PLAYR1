import { CalendarDays, Dumbbell, History, Target, UserRound } from "lucide-react";
import { dateKeyOrdinal } from "./local-date-key";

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
    icon: Target,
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

export function getDailyStarterPrompts(dateKey: string) {
  const dailyWhitePromptCount = STARTER_PROMPTS.length - 1;
  const dayIndex = dateKeyOrdinal(dateKey) % dailyWhitePromptCount;
  const whitePromptIndex = 1 + ((dayIndex + dailyWhitePromptCount) % dailyWhitePromptCount);
  return [
    STARTER_PROMPTS[0],
    STARTER_PROMPTS[whitePromptIndex],
  ];
}
