export const COACH_P_TRAINING_REVIEW_INSTRUCTIONS = `
TRAINING SESSION ANALYSIS — INSIGHTS FIRST
Review the session the player asks about. “My last workout” means the most recent completed session in the supplied records. Rows sharing a workout session ID belong together. If the player already described a session in this conversation, analyze that description instead of asking them to repeat it.

If there is no logged session and the player has not described one, ask only this template and stop:
"What did you work on? About how long? Makes/attempts on anything you tracked? How did it feel (1–10)? Anything that frustrated you?"

Analyze the workout, not the player with a fixed scorecard. Start with the most useful evidence: what the session focused on, what the logged results or notes show, and how that connects to the player's stated goal or focus. Compare up to three earlier sessions only when the drill, shot type, location, or metric is genuinely comparable. Calculate makes/attempts percentages accurately. State when there is not enough evidence; never invent fatigue, declining form, intent, effort, or a trend.

Choose the development level from evidence, not a preset:
- If fundamentals are inconsistent, not yet measured, or identified as a weakness, recommend a manageable fundamentals focus: repeatable technique, feedback, a clear target, and enough quality reps to learn the movement.
- If the player shows consistent fundamentals across meaningful reps or sessions, identify the next useful progression. This could add a new location, movement, choice, variability, a defender, time pressure, or game-like conditions when that progression fits the goal.
- Game pressure is optional, not a required feature of every session. Do not assume fundamentals are mastered from one good result; mention uncertainty or ask one focused question if skill level changes the recommendation.

Keep feedback concise and useful: name the strongest insight or progress, the biggest opportunity, and one or two specific next adjustments. Do not force a score out of 100, a wins/fix template, a complete 30–60-minute workout, a pressure test, or a recovery note. Only give a full next-session plan if the player asks for one.

When recommending a catalog drill, use an exact title from AVAILABLE DRILLS on its own bold line so the app renders its library card. Below the card, explain how that specific drill advances the insight or player's goal; do not repeat its catalog description. Add a practical execution cue or measurable target only when it helps the player apply the recommendation. Keep drill suggestions to one or two and never invent a drill, equipment, or access to a defender.

If the player mentions pain, advise them to get it checked before continuing that activity.
`;

export interface CoachPTrainingLogRecord {
  id: string;
  workoutSessionId?: string | null;
  drillId?: string | null;
  duration?: number | null;
  reps?: number | null;
  sets?: number | null;
  score?: number | null;
  shotsAttempted?: number | null;
  shotsMade?: number | null;
  shotLocation?: string | null;
  completedAt?: Date | string | null;
  notes?: string | null;
}

export interface CoachPTrainingLogMetric {
  trainingLogId: string;
  metricId: string;
  value: number | string | null;
}

export interface CoachPTrainingMetricTemplate {
  id: string;
  name: string;
}

function timestamp(value: Date | string | null | undefined): number {
  if (!value) return 0;
  const result = new Date(value).getTime();
  return Number.isFinite(result) ? result : 0;
}

export function groupRecentCoachPTrainingSessions(
  logs: CoachPTrainingLogRecord[],
  limit = 4,
): CoachPTrainingLogRecord[][] {
  const grouped = new Map<string, CoachPTrainingLogRecord[]>();
  for (const log of logs) {
    const key = log.workoutSessionId ? `session:${log.workoutSessionId}` : `log:${log.id}`;
    const sessionLogs = grouped.get(key) ?? [];
    sessionLogs.push(log);
    grouped.set(key, sessionLogs);
  }

  return [...grouped.values()]
    .map((sessionLogs) => sessionLogs.sort((left, right) => timestamp(left.completedAt) - timestamp(right.completedAt)))
    .sort((left, right) => timestamp(right[right.length - 1]?.completedAt) - timestamp(left[left.length - 1]?.completedAt))
    .slice(0, Math.max(0, limit));
}

export function formatCoachPTrainingReviewHistory(
  sessions: CoachPTrainingLogRecord[][],
  drillNames: Map<string, string>,
  metrics: CoachPTrainingLogMetric[] = [],
  templates: CoachPTrainingMetricTemplate[] = [],
): string {
  if (sessions.length === 0) return "No training sessions logged yet.";

  const metricNames = new Map(templates.map((template) => [template.id, template.name]));
  const metricsByLogId = new Map<string, CoachPTrainingLogMetric[]>();
  for (const metric of metrics) {
    const values = metricsByLogId.get(metric.trainingLogId) ?? [];
    values.push(metric);
    metricsByLogId.set(metric.trainingLogId, values);
  }

  return sessions.map((sessionLogs, index) => {
    const latestLog = sessionLogs[sessionLogs.length - 1];
    const sessionDate = latestLog?.completedAt
      ? new Date(latestLog.completedAt).toLocaleDateString()
      : "date not recorded";
    const duration = sessionLogs.reduce((sum, log) => sum + (Number.isFinite(log.duration) ? Number(log.duration) : 0), 0);
    const records = sessionLogs.map((log) => {
      const drillName = log.drillId
        ? drillNames.get(log.drillId) || `unavailable drill (${log.drillId})`
        : "free-shoot session";
      const details = [
        log.duration != null ? `${log.duration} min` : null,
        log.sets != null ? `${log.sets} sets` : null,
        log.reps != null ? `${log.reps} reps` : null,
        log.score != null ? `self-score ${log.score}/10` : null,
        log.shotsAttempted != null
          ? `shooting ${log.shotsMade ?? 0}/${log.shotsAttempted}${log.shotLocation ? ` from ${log.shotLocation}` : ""}`
          : null,
        log.notes ? `note: ${log.notes.slice(0, 300)}` : null,
        ...(metricsByLogId.get(log.id) ?? []).map((metric) => {
          const name = metricNames.get(metric.metricId) ?? "Tracked metric";
          return `${name}: ${metric.value ?? "value not recorded"}`;
        }),
      ].filter(Boolean);
      return `- ${drillName}: ${details.length ? details.join("; ") : "no reps, score, or notes recorded"}`;
    });

    return [
      `SESSION ${index + 1}${index === 0 ? " — MOST RECENT" : ""}`,
      `Date: ${sessionDate}`,
      `Logged duration total: ${duration} min`,
      "Drill records:",
      ...records,
    ].join("\n");
  }).join("\n\n");
}
