import type { NotificationCategory } from "@shared/schema";

export function getSupportMessagePushCategory(isActiveCohortMember: boolean): NotificationCategory | null {
  return isActiveCohortMember ? "adminCohortMessages" : null;
}

export function getCustomWorkoutRequestPushCategory(
  source: "shooting-cohort" | "general",
): NotificationCategory | null {
  return source === "shooting-cohort" ? "adminCustomWorkouts" : null;
}
