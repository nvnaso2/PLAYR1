const WEEKDAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

type CohortWorkoutDay = {
  cohortWeek?: number | null;
  cohortDay?: string | null;
  createdAt: string;
  workoutId?: string;
};

export function sortPracticeDays(days: string[]): string[] {
  return [...days].sort((a, b) => {
    const aIndex = WEEKDAY_ORDER.indexOf(a.trim().toLowerCase());
    const bIndex = WEEKDAY_ORDER.indexOf(b.trim().toLowerCase());
    return (aIndex < 0 ? WEEKDAY_ORDER.length : aIndex)
      - (bIndex < 0 ? WEEKDAY_ORDER.length : bIndex)
      || a.localeCompare(b);
  });
}

export function sortCohortWorkoutsByDay<T extends CohortWorkoutDay>(
  assignments: T[],
  scheduledDays: string[],
): T[] {
  const orderedScheduledDays = sortPracticeDays(scheduledDays);
  const scheduledDayOrder = new Map(orderedScheduledDays.map((day, index) => [day.trim().toLowerCase(), index]));
  const getDayOrder = (day?: string | null) => {
    const normalizedDay = day?.trim().toLowerCase();
    if (!normalizedDay) return orderedScheduledDays.length + WEEKDAY_ORDER.length;

    const scheduledOrder = scheduledDayOrder.get(normalizedDay);
    if (scheduledOrder != null) return scheduledOrder;

    const weekdayOrder = WEEKDAY_ORDER.indexOf(normalizedDay);
    return orderedScheduledDays.length + (weekdayOrder < 0 ? WEEKDAY_ORDER.length : weekdayOrder);
  };

  return [...assignments].sort((a, b) =>
    getDayOrder(a.cohortDay) - getDayOrder(b.cohortDay)
    || a.createdAt.localeCompare(b.createdAt)
    || (a.workoutId ?? "").localeCompare(b.workoutId ?? ""),
  );
}

export function sortCohortWorkoutsByWeekAndDay<T extends CohortWorkoutDay>(
  assignments: T[],
  scheduledDays: string[],
): T[] {
  const weeks = [...new Set(assignments.map((item) => item.cohortWeek ?? null))]
    .sort((a, b) => {
      if (a == null) return 1;
      if (b == null) return -1;
      return a - b;
    });

  return weeks.flatMap((week) => sortCohortWorkoutsByDay(
    assignments.filter((item) => (item.cohortWeek ?? null) === week),
    scheduledDays,
  ));
}
