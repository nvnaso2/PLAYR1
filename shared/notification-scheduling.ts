const HOUR_MS = 60 * 60 * 1000;
const INACTIVITY_THRESHOLD_MS = 48 * HOUR_MS;

type ZonedDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function getZonedDateParts(date: Date, timeZone: string): ZonedDateParts {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  }

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function dateKey({ year, month, day }: Pick<ZonedDateParts, "year" | "month" | "day">): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function shiftDateKey(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

function localDateTimeToUtc(date: string, timeZone: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Invalid local date: ${date}`);
  const [, yearText, monthText, dayText] = match;
  const desiredLocalAsUtc = Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText));
  let guess = desiredLocalAsUtc;

  // Correct the UTC guess until its displayed wall time matches local midnight.
  // This uses the zone's current offset for each date, including DST transitions.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const local = getZonedDateParts(new Date(guess), timeZone);
    const representedAsUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const correction = desiredLocalAsUtc - representedAsUtc;
    if (correction === 0) break;
    guess += correction;
  }
  return new Date(guess);
}

export function getLocalDateKey(date: Date, timeZone: string): string {
  return dateKey(getZonedDateParts(date, timeZone));
}

export function getLocalWeekKey(date: Date, timeZone: string): string {
  const local = getZonedDateParts(date, timeZone);
  const localMidnight = new Date(Date.UTC(local.year, local.month - 1, local.day));
  const daysSinceMonday = (localMidnight.getUTCDay() + 6) % 7;
  localMidnight.setUTCDate(localMidnight.getUTCDate() - daysSinceMonday);
  return localMidnight.toISOString().slice(0, 10);
}

export function getPreviousLocalWeekBounds(date: Date, timeZone: string): {
  periodKey: string;
  start: Date;
  end: Date;
} {
  const currentWeekKey = getLocalWeekKey(date, timeZone);
  const previousWeekKey = shiftDateKey(currentWeekKey, -7);
  return {
    periodKey: currentWeekKey,
    start: localDateTimeToUtc(previousWeekKey, timeZone),
    end: localDateTimeToUtc(currentWeekKey, timeZone),
  };
}

export function getCurrentLocalWeekBounds(date: Date, timeZone: string): {
  periodKey: string;
  start: Date;
  end: Date;
} {
  const periodKey = getLocalWeekKey(date, timeZone);
  return {
    periodKey,
    start: localDateTimeToUtc(periodKey, timeZone),
    end: localDateTimeToUtc(shiftDateKey(periodKey, 7), timeZone),
  };
}

export function isLocalNoon(date: Date, timeZone: string): boolean {
  return getZonedDateParts(date, timeZone).hour === 12;
}

export function isLocalMondayNoon(date: Date, timeZone: string): boolean {
  const local = getZonedDateParts(date, timeZone);
  const weekday = new Date(Date.UTC(local.year, local.month - 1, local.day)).getUTCDay();
  return weekday === 1 && local.hour === 12;
}

export function isLocalSundayNoon(date: Date, timeZone: string): boolean {
  const local = getZonedDateParts(date, timeZone);
  const weekday = new Date(Date.UTC(local.year, local.month - 1, local.day)).getUTCDay();
  return weekday === 0 && local.hour === 12;
}

export function isTrainingInactive(
  now: Date,
  lastCompletedWorkout: Date | null,
): boolean {
  if (!lastCompletedWorkout || lastCompletedWorkout.getTime() > now.getTime()) return false;
  return now.getTime() - lastCompletedWorkout.getTime() >= INACTIVITY_THRESHOLD_MS;
}

export function getTrainingInactivityPeriodKey(lastCompletedWorkout: Date): string {
  return `inactive-since:${lastCompletedWorkout.toISOString()}`;
}

export function getHubWeeklyGoalReminder(
  weeklyTarget: number,
  workoutsThisWeek: number,
): { title: string; body: string } | null {
  const remaining = Math.max(0, weeklyTarget - workoutsThisWeek);
  if (remaining === 0) return null;
  return {
    title: "Finish this week's training goal",
    body: `${workoutsThisWeek}/${weeklyTarget} workouts completed this week. ${remaining} more workout${remaining === 1 ? "" : "s"} to meet your weekly goal and keep your streak going.`,
  };
}

export function getTrainingInactivityThresholdMs(): number {
  return INACTIVITY_THRESHOLD_MS;
}
