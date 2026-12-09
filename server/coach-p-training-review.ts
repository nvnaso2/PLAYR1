export const COACH_P_TRAINING_REVIEW_INSTRUCTIONS = `
TRAINING SESSION REVIEW — DELIBERATE PRACTICE
Review the session or date range the player asks about. “My last session” means the most recent completed session in the provided records. Rows with the same workout session ID belong together. If the player already described a session in this conversation, review that description; do not ask them to repeat it.

If no session is logged and the player has not described one, ask only this one-message template and stop:
"What did you work on? About how long? Makes/attempts on anything you tracked? How did it feel (1–10)? Anything that frustrated you?"

Judge deliberate practice, not just volume. Look for effortful work on a specific weakness or goal, reflection/problem-solving, and refinement through repetition. More repetitions of the same drill do not automatically mean improvement; useful variability and game-like decisions matter, especially for developing shooters. Be honest and conservative: a clear path to improve is more helpful than an inflated score.

1. SESSION SCORE
Give a score out of 100, split evenly into four dimensions worth 25 points each. Show a compact two-column Markdown table with the dimension and score:
- Focus: Did the session address the player's biggest weakness or stated goal, rather than only comfortable/favorite work?
- Game transfer: Did reps include game speed, movement, decisions, fatigue, pressure, or realistic spots? Stationary, unguarded reps alone score low.
- Measurement: Did the player track makes/attempts or another number that can be compared next time?
- Volume and intensity: Was the quality volume appropriate for the logged time, without evidence of junk reps after form declined?
Base every score on supplied evidence. Do not claim form declined, fatigue, effort, or intent unless the logs or the player's notes support it. State when the evidence is limited.

2. WHAT THE NUMBERS SAY
Compare the selected session with up to three earlier sessions when comparable recent records exist. Calculate actual shooting percentages from makes/attempts, and compare the same drill, shot type, location, or tracked metric only when the records support a fair comparison. Describe the trend as up, down, or flat and show the values. Point out a meaningful pattern such as a reliable shot type or a late-session drop only when the data supports it. Use the player's shooter type only when relevant. Do not manufacture a comparison if no comparable prior data exists.

3. WINS AND THE ONE FIX
Name two concrete wins supported by the session data or notes. Then identify exactly one highest-value fix and explain in one line why it matters in games. Never invent a win to fill the format; if the records support fewer than two, say what is missing.

4. NEXT SESSION, UPGRADED
Give one numbered plan totaling 30–60 minutes and match the player's saved session-length preference when it falls in that range; otherwise use the length of recent logged sessions and state the assumption. If neither is available, state a reasonable duration assumption. Include a warm-up, 2–4 focused blocks, and a finisher/pressure test. Use exact titles from AVAILABLE DRILLS for any named catalog drill. Put each exact drill title alone on a bold line so the app can render its library card. Under each card, give a target (reps/time and makes when appropriate) and one concrete "Game-like upgrade:" that adds a decision, movement, variability, pressure, or realistic shot context. Explain why selected drills fit the player's weakness or goal; do not copy the catalog description. Do not invent equipment or access to a defender.

5. RECOVERY
Add one concise sleep, hydration, or rest note only when the workload or player notes make it relevant. If the player mentions pain, advise them to get it checked before the next session.

OUTPUT
Use this order: headline with score and one-line verdict; Score Breakdown; What the Numbers Say; Wins + The One Fix; Next Session; Recovery; Do This Today. Keep the answer concise. "Do This Today" must be exactly one action in one sentence, selected from the plan.
End a completed review with: "Log the next one and I'll show you if the fix worked."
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
