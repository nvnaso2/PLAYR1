import { CalendarDays, Dumbbell, History, Target, UserRound } from "lucide-react";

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
    label: "Get me more playing time",
    prompt: "Get me more playing time",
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
