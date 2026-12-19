import test from "node:test";
import assert from "node:assert/strict";
import { shouldGrantRevenueCatProAccess } from "../server/revenuecat";

const now = Date.UTC(2026, 11, 19, 12);

test("a canceled Apple subscription remains active through its paid period", () => {
  assert.equal(shouldGrantRevenueCatProAccess({
    hasProEntitlement: true,
    eventType: "cancellation",
    expiresAt: new Date(now + 86_400_000),
    now,
  }), true);
});

test("expired, refunded, and unrelated events do not grant Pro", () => {
  for (const eventType of ["expiration", "refund"]) {
    assert.equal(shouldGrantRevenueCatProAccess({
      hasProEntitlement: true,
      eventType,
      expiresAt: new Date(now + 86_400_000),
      now,
    }), false);
  }

  assert.equal(shouldGrantRevenueCatProAccess({
    hasProEntitlement: true,
    eventType: "renewal",
    expiresAt: new Date(now - 1),
    now,
  }), false);

  assert.equal(shouldGrantRevenueCatProAccess({
    hasProEntitlement: false,
    eventType: "renewal",
    expiresAt: new Date(now + 86_400_000),
    now,
  }), false);

  assert.equal(shouldGrantRevenueCatProAccess({
    hasProEntitlement: true,
    eventType: "initial_purchase",
    expiresAt: null,
    now,
  }), false);
});
