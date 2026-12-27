export const THREE_FOR_THREE_WORKOUTS = ["baseline", "builder", "personalized"] as const;
export type ThreeForThreeWorkout = typeof THREE_FOR_THREE_WORKOUTS[number];
export type ThreeForThreeLoggingMode = "track" | "complete";

export type ThreeForThreeCompletion = {
  completedAt: string;
  loggingMode: ThreeForThreeLoggingMode;
};

export type ThreeForThreeState = {
  startedAt: string;
  endsAt: string;
  completions: Partial<Record<ThreeForThreeWorkout, ThreeForThreeCompletion>>;
  profileCompletedAt?: string;
  rewardGrantedAt?: string;
  rewardType?: "existing-pro" | "promotion";
  rewardCelebrationShownAt?: string;
  expiryNoticeShownAt?: string;
  keepProNoticeShownAt?: string;
};

export function canStartThreeForThree(signupStage: unknown, legacyJourneyComplete: unknown): boolean {
  if (legacyJourneyComplete === true) return false;
  return signupStage === "welcome" || signupStage === "journey";
}

export function isChallengeInWindow(state: ThreeForThreeState, now: Date): boolean {
  const start = new Date(state.startedAt).getTime();
  const end = new Date(state.endsAt).getTime();
  return Number.isFinite(start) && Number.isFinite(end) && now.getTime() >= start && now.getTime() < end;
}

export function getThreeForThreeCompletedCount(state: ThreeForThreeState): number {
  return THREE_FOR_THREE_WORKOUTS.filter((workout) => Boolean(state.completions[workout]?.completedAt)).length;
}

export function isThreeForThreeFinished(state: ThreeForThreeState, now: Date): boolean {
  return getThreeForThreeCompletedCount(state) === THREE_FOR_THREE_WORKOUTS.length || !isChallengeInWindow(state, now);
}

export function addThreeForThreeCompletion(
  state: ThreeForThreeState,
  workout: ThreeForThreeWorkout,
  loggingMode: ThreeForThreeLoggingMode,
  now: Date,
): ThreeForThreeState {
  if (!isChallengeInWindow(state, now) || state.completions[workout]) return state;
  return {
    ...state,
    completions: {
      ...state.completions,
      [workout]: { completedAt: now.toISOString(), loggingMode },
    },
  };
}

export function applyThreeForThreeReward(
  state: ThreeForThreeState,
  playerAlreadyHasPro: boolean,
  now: Date,
): { state: ThreeForThreeState; promotionExpiresAt: Date | null } {
  if (state.rewardGrantedAt || getThreeForThreeCompletedCount(state) !== THREE_FOR_THREE_WORKOUTS.length) {
    return { state, promotionExpiresAt: null };
  }
  const start = new Date(state.startedAt).getTime();
  const end = new Date(state.endsAt).getTime();
  const completionsInWindow = THREE_FOR_THREE_WORKOUTS.every((workout) => {
    const completedAt = new Date(state.completions[workout]?.completedAt ?? "").getTime();
    return Number.isFinite(completedAt) && completedAt >= start && completedAt < end;
  });
  if (!completionsInWindow) return { state, promotionExpiresAt: null };
  const rewardState: ThreeForThreeState = {
    ...state,
    rewardGrantedAt: now.toISOString(),
    rewardCelebrationShownAt: now.toISOString(),
    ...(playerAlreadyHasPro ? { rewardType: "existing-pro" } : { rewardType: "promotion" }),
  };
  return {
    state: rewardState,
    promotionExpiresAt: playerAlreadyHasPro ? null : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
  };
}

export function isThreeForThreePromotionActive(expiresAt: Date | null | undefined, now: Date): boolean {
  return Boolean(expiresAt && expiresAt.getTime() > now.getTime());
}

export function createThreeForThreeState(now: Date): ThreeForThreeState {
  const startedAt = now.toISOString();
  return {
    startedAt,
    endsAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    completions: {},
  };
}

export function getThreeForThreeReminderDay(
  state: ThreeForThreeState,
  now: Date,
  timeZone: string,
): 2 | 5 | null {
  if (!isChallengeInWindow(state, now) || getThreeForThreeCompletedCount(state) === THREE_FOR_THREE_WORKOUTS.length) {
    return null;
  }
  const localDateKey = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };
  const dateOrdinal = (key: string) => {
    const [year, month, day] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  const elapsedDays = Math.floor((dateOrdinal(localDateKey(now)) - dateOrdinal(localDateKey(new Date(state.startedAt)))) / 86_400_000);
  return elapsedDays === 1 ? 2 : elapsedDays === 4 ? 5 : null;
}
