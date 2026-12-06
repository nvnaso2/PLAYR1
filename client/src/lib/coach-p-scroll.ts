export type CoachPScrollMetrics = {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
};

export const COACH_P_FOLLOW_THRESHOLD_PX = 120;

export function isAtCoachPLatest(
  metrics: CoachPScrollMetrics,
  threshold = COACH_P_FOLLOW_THRESHOLD_PX,
): boolean {
  return metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight < threshold;
}
