import assert from "node:assert/strict";
import test from "node:test";
import {
  buildNativeSubscription,
  extractOneSignalErrors,
  interpretOneSignalNotificationResponse,
} from "../server/push-one-signal-utils";

test("development iOS push tokens carry the OneSignal sandbox test type", () => {
  assert.deepEqual(buildNativeSubscription("iOSPush", "debug-token", "development"), {
    type: "iOSPush",
    token: "debug-token",
    enabled: true,
    test_type: 1,
  });
});

test("production iOS and Android subscriptions do not carry an APNs sandbox test type", () => {
  assert.deepEqual(buildNativeSubscription("iOSPush", "release-token", "production"), {
    type: "iOSPush",
    token: "release-token",
    enabled: true,
  });
  assert.deepEqual(buildNativeSubscription("AndroidPush", "android-token"), {
    type: "AndroidPush",
    token: "android-token",
    enabled: true,
  });
});

test("OneSignal notification errors are preserved when no notification ID is returned", () => {
  assert.deepEqual(interpretOneSignalNotificationResponse({
    errors: ["No subscribed players found", "Invalid APNs credentials"],
  }), {
    result: "no_subscription",
    errors: ["No subscribed players found", "Invalid APNs credentials"],
  });
});

test("OneSignal successful notification responses retain the message ID", () => {
  assert.deepEqual(interpretOneSignalNotificationResponse({ id: "message-123" }), {
    result: "sent",
    notificationId: "message-123",
    errors: [],
  });
});

test("OneSignal errors are bounded and support message-based API errors", () => {
  assert.deepEqual(extractOneSignalErrors({ message: "Invalid request" }), ["Invalid request"]);
  assert.equal(extractOneSignalErrors({ errors: ["x".repeat(700)] })[0].length, 500);
});

