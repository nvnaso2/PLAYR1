import { dateKeyOrdinal } from "./local-date-key";

export const COACH_P_QUESTION_BANK = [
  "What is one habit that would make me more reliable in games?",
  "How can I make quicker reads when the defense changes?",
  "What can help me protect the ball against pressure?",
  "How do I change pace without overdribbling?",
  "What should I look for before driving into the lane?",
  "How can I create space without relying on a risky move?",
  "What helps me stay balanced on a catch-and-shoot?",
  "How can I get into my shot faster without rushing?",
  "What should I read when a defender closes out?",
  "How can I reset after a missed shot?",
  "How can I finish through contact and stay in control?",
  "What can help me choose the right finish around help?",
  "How can I use my non-dominant hand more confidently?",
  "What should I notice before making a pass off a drive?",
  "How can I make accurate passes when moving at game speed?",
  "What can help me avoid turnovers without playing too cautiously?",
  "How can I stay in front when an opponent changes direction?",
  "What should I watch to recognize screens earlier?",
  "How can I close out under control?",
  "What is a simple way to communicate more on defense?",
  "What should I watch off the ball to anticipate the next play?",
  "How can I decide when to attack, pass, or reset?",
  "What can help me stay composed after a mistake?",
  "How do I prepare mentally for a game?",
  "What should a focused basketball warm-up include?",
  "How can I keep my energy late in a game?",
  "How can I improve my rebounding position before the shot?",
  "What should I review in game film to learn faster?",
  "How can I make a short individual practice more effective?",
  "What is one cue I can use to stay focused each possession?",
] as const;

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

export function getCoachPromptForVisit(visitIndex: number): string {
  if (!Number.isSafeInteger(visitIndex) || visitIndex < 0) {
    throw new Error("Coach P prompt visits require a non-negative whole-number visit index.");
  }
  return COACH_P_QUESTION_BANK[
    positiveModulo(visitIndex, COACH_P_QUESTION_BANK.length)
  ];
}

export function getDailyCoachPrompt(dateKey: string): string {
  return COACH_P_QUESTION_BANK[
    positiveModulo(dateKeyOrdinal(dateKey), COACH_P_QUESTION_BANK.length)
  ];
}
