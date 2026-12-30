export type TrainingStreakSummary = {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
};

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function previousDateKey(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function calculateTrainingStreak(
  activityDateKeys: readonly (string | null | undefined)[],
  previousLongest = 0,
): TrainingStreakSummary {
  const dates = [...new Set(activityDateKeys.filter(
    (date): date is string => Boolean(date && isValidDateKey(date)),
  ))].sort();
  if (dates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: Math.max(0, previousLongest),
      lastCompletedDate: null,
    };
  }

  const dateSet = new Set(dates);
  let longestFromDates = 0;
  let run = 0;
  let prior: string | null = null;
  for (const date of dates) {
    run = prior && previousDateKey(date) === prior ? run + 1 : 1;
    longestFromDates = Math.max(longestFromDates, run);
    prior = date;
  }

  const lastCompletedDate = dates[dates.length - 1];
  let currentStreak = 1;
  let cursor = lastCompletedDate;
  while (dateSet.has(previousDateKey(cursor))) {
    cursor = previousDateKey(cursor);
    currentStreak += 1;
  }

  return {
    currentStreak,
    longestStreak: Math.max(0, previousLongest, longestFromDates),
    lastCompletedDate,
  };
}
