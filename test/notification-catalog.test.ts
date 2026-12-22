import assert from "node:assert/strict";
import test from "node:test";
import { NOTIFICATION_CATALOG } from "../shared/notification-catalog";

test("notification lab uses the requested message and workout titles", () => {
  const notifications = new Map(NOTIFICATION_CATALOG.map((item) => [item.id, item]));

  assert.equal(notifications.get("player-cohort-message")?.title, "New Message");
  assert.equal(notifications.get("admin-cohort-message")?.title, "New Message");
  assert.equal(notifications.get("admin-custom-workout")?.title, "Workout Request");
});

test("notification lab previews weekly progress and custom workout reminder copy", () => {
  const notifications = new Map(NOTIFICATION_CATALOG.map((item) => [item.id, item]));

  assert.match(notifications.get("player-streak")?.body ?? "", /\b2\/3\b/);
  assert.equal(notifications.get("player-training-suggestion")?.title, "Do next workout?");
  assert.equal(
    notifications.get("player-training-suggestion")?.body,
    "No workout has been logged in 2 days. Here is a custom workout for you.",
  );
});
