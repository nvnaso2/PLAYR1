import assert from "node:assert/strict";
import test from "node:test";
import { NOTIFICATION_CATEGORIES } from "@shared/schema";
import { NOTIFICATION_CATALOG } from "@shared/notification-catalog";
import { normalizeNotificationCategories } from "../server/push";

test("notification preferences expose only the selected categories by default", () => {
  const preferences = normalizeNotificationCategories(null);

  assert.deepEqual(Object.keys(preferences).sort(), [...NOTIFICATION_CATEGORIES].sort());
  assert.ok(Object.values(preferences).every((enabled) => enabled));
});

test("legacy opt-outs map to matching new categories without restoring old categories", () => {
  const preferences = normalizeNotificationCategories({
    messages: false,
    drills: false,
    programs: false,
    weeklySummary: false,
    adminInbox: false,
    adminWeeklyDigest: false,
  });

  assert.equal(preferences.cohortMessages, false);
  assert.equal(preferences.adminCohortMessages, false);
  assert.equal(preferences.cohortWorkouts, false);
  assert.equal(preferences.courses, false);
  assert.equal(preferences.weeklySummary, false);
  assert.equal("adminInbox" in preferences, false);
  assert.equal(preferences.adminWeeklyDigest, false);
  assert.equal(preferences.streakReminders, true);
  assert.equal("messages" in preferences, false);
});

test("explicit new preferences take precedence over legacy values", () => {
  const preferences = normalizeNotificationCategories({
    messages: false,
    cohortMessages: true,
    adminCohortMessages: false,
  });

  assert.equal(preferences.cohortMessages, true);
  assert.equal(preferences.adminCohortMessages, false);
});

test("notification previews contain only the selected categories", () => {
  assert.equal(NOTIFICATION_CATALOG.length, NOTIFICATION_CATEGORIES.length);
  assert.deepEqual(
    new Set(NOTIFICATION_CATALOG.map((item) => item.category)),
    new Set(NOTIFICATION_CATEGORIES),
  );
});
