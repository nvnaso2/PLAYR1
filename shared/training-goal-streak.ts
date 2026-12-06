const DAY_MS = 24 * 60 * 60 * 1000;

export type WeeklyTrainingGoalStreak = {
  currentStreak: number;
  longestStreak: number;
  weeklyTarget: number;
  sessionsThisWeek: number;
  goalMetThisWeek: boolean;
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
  completedAtValues: ReadonlyArray<Date | string | null | undefined>,
  weeklyTarget: number,
  now: Date = new Date(),
  timeZone = "UTC",
): WeeklyTrainingGoalStreak {
  const target = Math.min(7, Math.max(1, Math.floor(Number(weeklyTarget) || 1)));
  const todayKey = localDateKey(now, timeZone) ?? localDateKey(now, "UTC")!;
  const currentWeekStart = weekStart(todayKey);
  const daysByWeek = new Map<string, Set<string>>();

  for (const value of completedAtValues) {
    if (value == null) continue;
    const completedAt = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(completedAt.getTime())) continue;
    const completedDay = localDateKey(completedAt, timeZone) ?? localDateKey(completedAt, "UTC");
    if (!completedDay || completedDay > todayKey) continue;
    const start = weekStart(completedDay);
    const days = daysByWeek.get(start) ?? new Set<string>();
    days.add(completedDay);
    daysByWeek.set(start, days);
  }

  const currentWeekDays = daysByWeek.get(currentWeekStart)?.size ?? 0;
  const earliestWeek = [...daysByWeek.keys()].sort()[0] ?? currentWeekStart;
  const goalMet = (start: string) => (daysByWeek.get(start)?.size ?? 0) >= target;

  let currentStreak = 0;
  for (let start = addDays(currentWeekStart, -7); start >= earliestWeek; start = addDays(start, -7)) {
    if (!goalMet(start)) break;
    currentStreak += 1;
  }
  if (goalMet(currentWeekStart)) currentStreak += 1;

  let longestStreak = 0;
  let runningStreak = 0;
  for (let start = earliestWeek; start <= currentWeekStart; start = addDays(start, 7)) {
    runningStreak = goalMet(start) ? runningStreak + 1 : 0;
    longestStreak = Math.max(longestStreak, runningStreak);
  }

  return {
    currentStreak,
    longestStreak,
    weeklyTarget: target,
    sessionsThisWeek: currentWeekDays,
    goalMetThisWeek: currentWeekDays >= target,
  };
}
