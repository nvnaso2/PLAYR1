export type CohortWeekAssignment = {
  cohortWeek?: number | null;
  status: string;
  workoutId: string;
  createdAt: string;
};

import { getShootingCohortWeekNumber } from "@shared/shooting-cohort";

export { getShootingCohortWeekNumber };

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

export function getItemsForCohortWeek<T extends { createdAt: string; cohortWeek?: number | null }>(
  items: T[],
  cohortStartDate: string,
  selectedWeek: number,
): T[] {
  return items.filter((item) => (
    item.cohortWeek ?? getShootingCohortWeekNumber(item.createdAt, cohortStartDate)
  ) === selectedWeek);
}
