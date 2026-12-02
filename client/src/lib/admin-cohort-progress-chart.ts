import type { ShootingCohortAssessmentRecord } from "@/lib/shooting-cohort-api";
import {
  buildCohortWeeklyProgressChartData,
  type CohortWeeklyProgressChartRow,
} from "@/lib/cohort-weekly-progress-chart";

export type AdminPlayerProgressRow = CohortWeeklyProgressChartRow;

export function buildAdminPlayerProgressRows(
  assessments: ShootingCohortAssessmentRecord[],
  playerId: string,
): AdminPlayerProgressRow[] {
  return buildCohortWeeklyProgressChartData(
    assessments.filter((assessment) => assessment.userId === playerId),
  );
}
