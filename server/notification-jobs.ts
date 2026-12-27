import { db } from "./db";
import {
  notificationDispatches,
  notificationPreferences,
  playerSetupProfiles,
  trainingLogs,
  userProfiles,
} from "@shared/schema";
import { users } from "@shared/models/auth";
import { and, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { calculateWeeklyTrainingGoalStreak, getWeeklyTrainingTarget } from "@shared/training-goal-streak";
import {
  getThreeForThreeCompletedCount,
  getThreeForThreeReminderDay,
  type ThreeForThreeState,
} from "@shared/three-for-three";
import {
  getCurrentLocalWeekBounds,
  getLocalDateKey,
  getPreviousLocalWeekBounds,
  getTrainingInactivityPeriodKey,
  getHubWeeklyGoalReminder,
  isLocalMondayNoon,
  isLocalNoon,
  isLocalSundayNoon,
  isTrainingInactive,
} from "@shared/notification-scheduling";
import {
  getAdminUserIds,
  sendPushNotification,
} from "./push";

type PlayerNotificationRecipient = {
  userId: string;
  timeZone: string;
  createdAt: Date | null;
};

async function getPlayerNotificationRecipients(): Promise<PlayerNotificationRecipient[]> {
  const rows = await db.select({
    userId: users.id,
    timeZone: notificationPreferences.timeZone,
    createdAt: users.createdAt,
  }).from(users)
    .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
    .leftJoin(notificationPreferences, eq(notificationPreferences.userId, users.id))
    .where(or(isNull(userProfiles.isAdmin), eq(userProfiles.isAdmin, false)));

  return rows.map((row) => {
    const requestedTimeZone = row.timeZone || "UTC";
    let timeZone = "UTC";
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: requestedTimeZone });
      timeZone = requestedTimeZone;
    } catch {
      // Existing preference rows may contain stale or invalid zone names.
    }
    return { userId: row.userId, timeZone, createdAt: row.createdAt };
  });
}

function startOfUtcWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getUTCDay();
  const offset = day === 0 ? -6 : 1 - day;
  result.setUTCDate(result.getUTCDate() + offset);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

async function claimDispatch(userId: string, kind: string, periodKey: string): Promise<boolean> {
  const result = await db.insert(notificationDispatches).values({ userId, kind, periodKey })
    .onConflictDoNothing()
    .returning({ id: notificationDispatches.id });
  return result.length > 0;
}

async function sendWeeklyAdminDigest(weekStart: Date, periodKey: string) {
  const [newUsers, trackedMinutes, feedbackPosts, communityScores, monthBilling] = await Promise.all([
    db.execute(sql`SELECT COUNT(*)::int AS count FROM users WHERE created_at >= ${weekStart}`),
    db.execute(sql`SELECT COALESCE(SUM(duration), 0)::int AS minutes FROM training_logs WHERE completed_at >= ${weekStart}`),
    db.execute(sql`SELECT COUNT(*)::int AS count FROM feedback_posts WHERE created_at >= ${weekStart}`),
    db.execute(sql`SELECT COUNT(*)::int AS count FROM streak_challenge_attempts WHERE show_on_leaderboard = true AND created_at >= ${weekStart}`),
    db.execute(sql`
      SELECT
        COUNT(*)::int AS invoices,
        COALESCE(SUM(amount_paid), 0)::numeric AS revenue
      FROM stripe.invoices
      WHERE created >= date_trunc('month', CURRENT_DATE)
        AND paid = true
    `).catch(() => ({ rows: [{ invoices: 0, revenue: 0 }] } as any)),
  ]);

  const first = (result: any) => result.rows?.[0] ?? {};
  const billing = first(monthBilling);
  const body = [
    `${Number(first(newUsers).count || 0)} new users`,
    `${Number(first(trackedMinutes).minutes || 0)} tracked app minutes`,
    `${Number(first(feedbackPosts).count || 0)} new feedback posts`,
    `${Number(first(communityScores).count || 0)} community 3-pointer scores`,
    `${Number(billing.invoices || 0)} paid subscription invoices this month`,
    `$${Number(billing.revenue || 0).toFixed(2)} subscription revenue this month`,
  ].join(" · ");

  const adminIds = await getAdminUserIds();
  await Promise.all(adminIds.map(async (adminId) => {
    if (!await claimDispatch(adminId, "admin-weekly-digest", periodKey)) return;
    await sendPushNotification(adminId, {
      title: "PLAYR1 weekly report",
      body,
      url: "/admin",
    }, "adminWeeklyDigest");
  }));
}

async function sendWeeklyPlayerSummaries(now: Date, recipients: PlayerNotificationRecipient[]) {
  await Promise.all(recipients.filter(({ timeZone }) => isLocalMondayNoon(now, timeZone)).map(async (recipient) => {
    const { userId, timeZone } = recipient;
    const { periodKey, start, end } = getPreviousLocalWeekBounds(now, timeZone);
    const logs = await db.select({
      workoutSessionId: trainingLogs.workoutSessionId,
      completedAt: trainingLogs.completedAt,
      duration: trainingLogs.duration,
    }).from(trainingLogs).where(and(
      eq(trainingLogs.userId, userId),
      gte(trainingLogs.completedAt, start),
      lt(trainingLogs.completedAt, end),
    ));
    if (!await claimDispatch(userId, "player-weekly-summary", periodKey)) return;

    const workoutKeys = new Set<string>();
    let minutes = 0;
    for (const log of logs) {
      if (!log.completedAt) continue;
      workoutKeys.add(log.workoutSessionId
        ? `session:${log.workoutSessionId}`
        : `day:${getLocalDateKey(log.completedAt, timeZone)}`);
      minutes += log.duration || 0;
    }

    const workouts = workoutKeys.size;
    await sendPushNotification(userId, workouts > 0 ? {
      title: "Your PLAYR1 week",
      body: `${workouts} workout${workouts === 1 ? "" : "s"} completed · ${minutes} minute${minutes === 1 ? "" : "s"} trained`,
      url: "/progress",
    } : {
      title: "Let's get a workout in",
      body: "No workouts were logged last week. Start with a quick drill today.",
      url: "/hub",
    }, "weeklySummary");
  }));
}

async function sendReengagementReminders(now: Date, recipients: PlayerNotificationRecipient[]) {
  await Promise.all(recipients.filter(({ timeZone }) => isLocalNoon(now, timeZone)).map(async (recipient) => {
    const { userId, timeZone, createdAt } = recipient;
    const [row] = (await db.execute(sql`
      SELECT MAX(completed_at) AS last_completed
      FROM training_logs
      WHERE user_id = ${userId}
    `)).rows as any[];
    const lastCompletedWorkout = row?.last_completed
      ? new Date(row.last_completed)
      : createdAt;
    if (!isTrainingInactive(now, lastCompletedWorkout)) return;
    const periodKey = getTrainingInactivityPeriodKey(lastCompletedWorkout!);
    if (!await claimDispatch(userId, "training-suggestion", periodKey)) return;
    await sendPushNotification(userId, {
      title: "Do next workout?",
      body: "No workout has been logged in 2 days. Here is a custom workout for you.",
      url: "/hub",
    }, "trainingSuggestions");
  }));
}

async function sendStreakReminders(now: Date, recipients: PlayerNotificationRecipient[]) {
  await Promise.all(recipients.filter(({ timeZone }) => isLocalSundayNoon(now, timeZone)).map(async (recipient) => {
    const { userId, timeZone } = recipient;
    const { periodKey, start } = getCurrentLocalWeekBounds(now, timeZone);
    const [setup] = await db.select({ answers: playerSetupProfiles.answers })
      .from(playerSetupProfiles)
      .where(eq(playerSetupProfiles.userId, userId))
      .limit(1);
    const logs = await db.select({
      completedAt: trainingLogs.completedAt,
      workoutSessionId: trainingLogs.workoutSessionId,
    }).from(trainingLogs).where(and(
      eq(trainingLogs.userId, userId),
      gte(trainingLogs.completedAt, start),
      lt(trainingLogs.completedAt, now),
    ));
    const goal = calculateWeeklyTrainingGoalStreak(
      logs,
      getWeeklyTrainingTarget(setup?.answers ?? null),
      now,
      timeZone,
    );
    const reminder = getHubWeeklyGoalReminder(goal.weeklyTarget, goal.workoutsThisWeek);
    if (!reminder || !await claimDispatch(userId, "streak-reminder", periodKey)) return;
    await sendPushNotification(userId, {
      ...reminder,
      url: "/hub",
    }, "streakReminders");
  }));
}

async function sendThreeForThreeReminders(now: Date, recipients: PlayerNotificationRecipient[]) {
  await Promise.all(recipients.filter(({ timeZone }) => isLocalNoon(now, timeZone)).map(async ({ userId, timeZone }) => {
    const [setup] = await db.select({ answers: playerSetupProfiles.answers })
      .from(playerSetupProfiles).where(eq(playerSetupProfiles.userId, userId)).limit(1);
    const rawState = setup?.answers.threeForThree as ThreeForThreeState | undefined;
    if (!rawState || typeof rawState.startedAt !== "string" || !rawState.completions) return;
    if (getThreeForThreeCompletedCount(rawState) >= 3 || now.getTime() >= new Date(rawState.endsAt).getTime()) return;
    const reminderDay = getThreeForThreeReminderDay(rawState, now, timeZone);
    if (!reminderDay) return;
    const periodKey = `${new Date(rawState.startedAt).toISOString().slice(0, 10)}:day-${reminderDay}`;
    if (!await claimDispatch(userId, "three-for-three-reminder", periodKey)) return;
    await sendPushNotification(userId, {
      title: reminderDay === 2 ? "Your 3 for 3 Challenge is ready" : "Two challenge workouts left",
      body: reminderDay === 2
        ? "Start your shooting baseline, build a workout, and try your personalized session this week."
        : "Your seven-day challenge is still open. Finish the remaining workouts to complete your 3 for 3.",
      url: "/hub",
    }, "trainingSuggestions");
  }));
}

/**
 * The job is intentionally safe to call often. It only emits weekly work on
 * Local player reminders use each recipient's saved time zone and unique
 * dispatch rows, while the admin digest remains on its existing UTC schedule.
 */
export async function runNotificationJobs(now = new Date()): Promise<void> {
  const weekStart = startOfUtcWeek(now);
  const periodKey = weekStart.toISOString().slice(0, 10);
  const isDigestWindow = now.getUTCDay() === 1 && now.getUTCHours() === 13;

  if (isDigestWindow) {
    await sendWeeklyAdminDigest(weekStart, periodKey);
  }

  const recipients = await getPlayerNotificationRecipients();
  await Promise.all([
    sendWeeklyPlayerSummaries(now, recipients),
    sendReengagementReminders(now, recipients),
    sendStreakReminders(now, recipients),
    sendThreeForThreeReminders(now, recipients),
  ]);
}