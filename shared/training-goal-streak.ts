export type WeeklyTrainingGoalStreak = {
  currentStreak: number;
  longestStreak: number;
  weeklyTarget: number;
  workoutsThisWeek: number;
  goalMetThisWeek: boolean;
};

type TrainingActivity = Date | string | null | undefined | {
  completedAt: Date | string | null | undefined;
  workoutSessionId?: string | null;
};

function localDateKey(value: Date, timeZone: string): string | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(value);
    const part = (type: string) => parts.find((item) => item.type === type)?.value;
    const year = part("year");
    const month = part("month");
    const day = part("day");
    return year && month && day ? `${year}-${month}-${day}` : null;
  } catch {
    return null;
  }
}

function addDays(dateKey: string, amount: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function weekStart(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return addDays(dateKey, -daysSinceMonday);
}

export function getWeeklyTrainingTarget(answers?: Record<string, unknown> | null): number {
  const rawFrequency = Number(
    answers?.trainingDaysPerUnit ??
    answers?.trainingDaysPerPeriod ??
    answers?.trainingFrequency ??
    answers?.trainingDays,
  );
  if (!Number.isFinite(rawFrequency) || rawFrequency <= 0) return 1;

  const unit = answers?.trainingPeriodUnit ?? answers?.frequencyUnit;
  const sessionsPerWeek = unit === "month" ? rawFrequency * 12 / 52 : rawFrequency;
  return Math.min(7, Math.max(1, Math.ceil(sessionsPerWeek)));
}

export function calculateWeeklyTrainingGoalStreak(
  activities: ReadonlyArray<TrainingActivity>,
  weeklyTarget: number,
  now: Date = new Date(),
  timeZone = "UTC",
): WeeklyTrainingGoalStreak {
  const target = Math.min(7, Math.max(1, Math.floor(Number(weeklyTarget) || 1)));
  const todayKey = localDateKey(now, timeZone) ?? localDateKey(now, "UTC")!;
  const currentWeekStart = weekStart(todayKey);
  const workoutsByWeek = new Map<string, Set<string>>();

  for (const activity of activities) {
    const record = activity && typeof activity === "object" && !(activity instanceof Date)
      ? activity
      : null;
    const completedAtValue = record?.completedAt ?? activity as Date | string | null | undefined;
    if (completedAtValue == null) continue;
    const completedAt = completedAtValue instanceof Date ? completedAtValue : new Date(completedAtValue);
    if (!Number.isFinite(completedAt.getTime())) continue;
    const completedDay = localDateKey(completedAt, timeZone) ?? localDateKey(completedAt, "UTC");
    if (!completedDay || completedDay > todayKey) continue;
    const start = weekStart(completedDay);
    const workouts = workoutsByWeek.get(start) ?? new Set<string>();
    const sessionId = record?.workoutSessionId?.trim();
    workouts.add(sessionId ? `session:${sessionId}` : `day:${completedDay}`);
    workoutsByWeek.set(start, workouts);
  }

  const workoutsThisWeek = workoutsByWeek.get(currentWeekStart)?.size ?? 0;
  const earliestWeek = [...workoutsByWeek.keys()].sort()[0] ?? currentWeekStart;
  const goalMet = (start: string) => (workoutsByWeek.get(start)?.size ?? 0) >= target;

  let currentStreak = workoutsThisWeek;
  let precedingWeek = addDays(currentWeekStart, -7);
  while (precedingWeek >= earliestWeek && goalMet(precedingWeek)) {
    currentStreak += workoutsByWeek.get(precedingWeek)?.size ?? 0;
    precedingWeek = addDays(precedingWeek, -7);
  }

  let longestStreak = 0;
  let runningWorkoutStreak = 0;
  for (let start = earliestWeek; start < currentWeekStart; start = addDays(start, 7)) {
    if (goalMet(start)) {
      runningWorkoutStreak += workoutsByWeek.get(start)?.size ?? 0;
      longestStreak = Math.max(longestStreak, runningWorkoutStreak);
    } else {
      runningWorkoutStreak = 0;
    }
  }
  if (goalMet(currentWeekStart)) longestStreak = Math.max(longestStreak, currentStreak);

  return {
    currentStreak,
    longestStreak,
    weeklyTarget: target,
    workoutsThisWeek,
    goalMetThisWeek: workoutsThisWeek >= target,
  };
}
