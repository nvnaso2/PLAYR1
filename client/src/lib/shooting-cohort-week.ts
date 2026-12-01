export type CohortWeekAssignment = {
  cohortWeek?: number | null;
  status: string;
  workoutId: string;
  createdAt: string;
};

export function getShootingCohortWeekNumber(
  activityDate: string | Date,
  cohortStartDate: string | Date,
): number | null {
  const activity = new Date(activityDate).getTime();
  const start = new Date(cohortStartDate).getTime();
  if (!Number.isFinite(activity) || !Number.isFinite(start)) return null;

  const elapsedDays = Math.floor((activity - start) / 86_400_000);
  return Math.min(8, Math.max(1, Math.floor(elapsedDays / 7) + 1));
}

export function getCohortAssignmentsForWeek<T extends CohortWeekAssignment>(
  assignments: T[],
  selectedWeek: number,
): T[] {
  const active = [...assignments]
    .filter((assignment) => assignment.status !== "cancelled")
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const selected = active.filter((assignment) => assignment.cohortWeek === selectedWeek);
  const displayed = selected.length ? selected : active.filter((assignment) => assignment.cohortWeek == null);
  const seen = new Set<string>();

  return displayed.filter((assignment) => {
    if (seen.has(assignment.workoutId)) return false;
    seen.add(assignment.workoutId);
    return true;
  });
}

export function getItemsForCohortWeek<T extends { createdAt: string }>(
  items: T[],
  cohortStartDate: string,
  selectedWeek: number,
): T[] {
  return items.filter((item) =>
    getShootingCohortWeekNumber(item.createdAt, cohortStartDate) === selectedWeek,
  );
}
