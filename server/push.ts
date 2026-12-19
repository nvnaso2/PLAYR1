import webpush from "web-push";
import { randomUUID } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { db } from "./db";
import { pushSubscriptions, nativePushTokens, notificationPreferences, NOTIFICATION_CATEGORIES, type NotificationCategory, type NotificationCategoryPreferences } from "@shared/schema";
import { users } from "@shared/models/auth";
import { and, eq, isNull, or } from "drizzle-orm";

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:noreply@handlz.co";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

interface PushPayload {
  title: string;
  body: string;
  url?: string;
  icon?: string;
}

export type PushDeliveryResult = "sent" | "not_configured" | "disabled" | "no_subscription" | "delivery_failed";

export type { NotificationCategory };

const oneSignalConnectors = new ReplitConnectors();

function getOneSignalAppId() {
  return process.env.ONESIGNAL_APP_ID?.trim();
}

async function postOneSignal(path: string, payload: Record<string, unknown>) {
  const response = await oneSignalConnectors.proxy("onesignal", path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`OneSignal request failed with status ${response.status}`);
  }
  if (!responseText) return {};
  try {
    return JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function registerNativePushTokenWithOneSignal(
  userId: string,
  token: string,
  platform: string,
): Promise<"registered" | "not_configured"> {
  const appId = getOneSignalAppId();
  if (!appId) return "not_configured";

  const normalizedPlatform = platform.trim().toLowerCase();
  const type = normalizedPlatform === "ios"
    ? "iOSPush"
    : normalizedPlatform === "android"
      ? "AndroidPush"
      : null;
  if (!type) throw new Error("Unsupported native push platform");

  await postOneSignal(`/apps/${encodeURIComponent(appId)}/users`, {
    identity: { external_id: userId },
    subscriptions: [{ type, token, enabled: true }],
  });
  return "registered";
}

async function sendOneSignalPush(userId: string, payload: PushPayload) {
  const appId = getOneSignalAppId();
  if (!appId) return "not_configured" as const;

  const result = await postOneSignal("/notifications", {
    app_id: appId,
    include_aliases: { external_id: [userId] },
    target_channel: "push",
    headings: { en: payload.title },
    contents: { en: payload.body },
    ...(payload.url ? { data: { url: payload.url } } : {}),
    idempotency_key: randomUUID(),
  });
  return typeof result.id === "string" && result.id ? "sent" as const : "no_subscription" as const;
}

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  cohortMessages: "Messages from PLAYR1 Shooting Cohort",
  cohortWorkouts: "Workouts and Drills from PLAYR1 Shooting Cohort",
  courses: "New Course Published",
  weeklySummary: "Weekly Completed Work Summary",
  streakReminders: "Streak Continuation Reminders",
  trainingSuggestions: "Suggested Drill and Workout Reminders",
  adminCustomWorkouts: "Custom workout requests",
  adminFeedback: "Feedback posts",
  adminWeeklyDigest: "Weekly admin summary",
  adminCohortMessages: "Player messages in Shooting Cohort",
};

export const DEFAULT_NOTIFICATION_CATEGORIES: NotificationCategoryPreferences = Object.fromEntries(
  NOTIFICATION_CATEGORIES.map((category) => [category, true]),
) as NotificationCategoryPreferences;

const LEGACY_NOTIFICATION_CATEGORY_MAPPINGS: Partial<Record<NotificationCategory, readonly string[]>> = {
  cohortMessages: ["messages"],
  cohortWorkouts: ["drills"],
  courses: ["programs"],
  adminCohortMessages: ["messages"],
};

export function normalizeNotificationCategories(value: unknown): NotificationCategoryPreferences {
  const stored = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const normalized = { ...DEFAULT_NOTIFICATION_CATEGORIES };

  for (const category of NOTIFICATION_CATEGORIES) {
    if (typeof stored[category] === "boolean") {
      normalized[category] = stored[category] as boolean;
      continue;
    }
    for (const legacyCategory of LEGACY_NOTIFICATION_CATEGORY_MAPPINGS[category] ?? []) {
      if (typeof stored[legacyCategory] === "boolean") {
        normalized[category] = stored[legacyCategory] as boolean;
        break;
      }
    }
  }

  return normalized;
}

export async function getNotificationPreferences(userId: string) {
  const [row] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId));
  return {
    pushEnabled: row?.pushEnabled ?? true,
    categories: normalizeNotificationCategories(row?.categories),
    timeZone: row?.timeZone ?? "UTC",
    onboardingPromptSeen: row?.onboardingPromptSeen ?? false,
  };
}

export async function saveNotificationPreferences(
  userId: string,
  values: {
    pushEnabled?: boolean;
    categories?: NotificationCategoryPreferences;
    timeZone?: string;
    onboardingPromptSeen?: boolean;
  },
) {
  const current = await getNotificationPreferences(userId);
  const categories = normalizeNotificationCategories({ ...current.categories, ...(values.categories ?? {}) });
  const [row] = await db.insert(notificationPreferences).values({
    userId,
    pushEnabled: values.pushEnabled ?? current.pushEnabled,
    categories,
    timeZone: values.timeZone ?? current.timeZone,
    onboardingPromptSeen: values.onboardingPromptSeen ?? current.onboardingPromptSeen,
  }).onConflictDoUpdate({
    target: notificationPreferences.userId,
    set: {
      ...(values.pushEnabled === undefined ? {} : { pushEnabled: values.pushEnabled }),
      categories,
      ...(values.timeZone === undefined ? {} : { timeZone: values.timeZone }),
      ...(values.onboardingPromptSeen === undefined ? {} : { onboardingPromptSeen: values.onboardingPromptSeen }),
      updatedAt: new Date(),
    },
  }).returning();
  return {
    pushEnabled: row.pushEnabled,
    categories: normalizeNotificationCategories(row.categories),
    timeZone: row.timeZone ?? "UTC",
    onboardingPromptSeen: row.onboardingPromptSeen,
  };
}

export async function sendPushNotification(
  userId: string,
  payload: PushPayload,
  category: NotificationCategory,
  options?: { ignorePreferences?: boolean },
): Promise<PushDeliveryResult> {
  const preferences = await getNotificationPreferences(userId);
  if (!options?.ignorePreferences && (!preferences.pushEnabled || (category && preferences.categories[category] === false))) {
    return "disabled";
  }

  let delivered = 0;
  let providerConfigured = false;
  let deliveryFailed = false;

  if (vapidPublicKey && vapidPrivateKey) {
    providerConfigured = true;
    const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload)
        );
        delivered += 1;
      } catch (error: any) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
        } else {
          deliveryFailed = true;
        }
      }
    }
  }

  const nativeTokens = await db.select({ id: nativePushTokens.id })
    .from(nativePushTokens)
    .where(eq(nativePushTokens.userId, userId));
  const oneSignalAppId = getOneSignalAppId();
  if (oneSignalAppId) providerConfigured = true;
  if (nativeTokens.length > 0) {
    if (oneSignalAppId) {
      try {
        if (await sendOneSignalPush(userId, payload) === "sent") delivered += 1;
      } catch {
        deliveryFailed = true;
        console.error("OneSignal push delivery failed.");
      }
    }
  }

  if (delivered > 0) return "sent";
  if (deliveryFailed) return "delivery_failed";
  if (!providerConfigured) return "not_configured";
  return "no_subscription";
}

export async function getAdminUserIds(): Promise<string[]> {
  const rows = await db.select({ id: users.id }).from(users)
    .innerJoin(userProfilesForAdmin, eq(userProfilesForAdmin.userId, users.id))
    .where(eq(userProfilesForAdmin.isAdmin, true));
  return rows.map((row) => row.id);
}

// Kept as a small local table reference so the push module can target admins
// without importing the much larger application schema module.
import { userProfiles as userProfilesForAdmin } from "@shared/schema";

export async function sendPushToAdmins(payload: PushPayload, category: NotificationCategory): Promise<void> {
  const adminIds = await getAdminUserIds();
  await Promise.all(adminIds.map((userId) => sendPushNotification(userId, payload, category)));
}

export async function getPlayerUserIds(): Promise<string[]> {
  const rows = await db.select({ id: users.id }).from(users)
    .leftJoin(userProfilesForAdmin, eq(userProfilesForAdmin.userId, users.id))
    .where(or(isNull(userProfilesForAdmin.isAdmin), eq(userProfilesForAdmin.isAdmin, false)));
  return rows.map((row) => row.id);
}

export async function sendPushToPlayers(payload: PushPayload, category: NotificationCategory): Promise<void> {
  const playerIds = await getPlayerUserIds();
  await Promise.all(playerIds.map((userId) => sendPushNotification(userId, payload, category)));
}

export function getVapidPublicKey(): string | undefined {
  return vapidPublicKey;
}
