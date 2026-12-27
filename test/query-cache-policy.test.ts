import assert from "node:assert/strict";
import test from "node:test";
import { isPersistableQueryKey, isPersistedQueryCacheFresh, QUERY_CACHE_MAX_AGE } from "../client/src/lib/query-cache-policy";

test("persisted query cache includes API data but excludes auth and billing", () => {
  assert.equal(isPersistableQueryKey(["/api/drills"]), true);
  assert.equal(isPersistableQueryKey(["/api/profile"]), true);
  assert.equal(isPersistableQueryKey(["/api/auth/user"]), false);
  assert.equal(isPersistableQueryKey(["/api/billing/subscription"]), false);
  assert.equal(isPersistableQueryKey(["/api/stripe/checkout"]), false);
  assert.equal(isPersistableQueryKey(["/api/messages", "conversation"]), false);
  assert.equal(isPersistableQueryKey(["/api/three-for-three"]), false);
  assert.equal(isPersistableQueryKey(["/api/profile"], { subscriptionPlan: "pro" }), false);
  assert.equal(isPersistableQueryKey(["/api/profile"], { displayName: "Player" }), true);
});

test("persisted query cache expires at seven days", () => {
  const now = 1_000_000_000;
  assert.equal(isPersistedQueryCacheFresh(now - QUERY_CACHE_MAX_AGE, now), true);
  assert.equal(isPersistedQueryCacheFresh(now - QUERY_CACHE_MAX_AGE - 1, now), false);
  assert.equal(isPersistedQueryCacheFresh(0, now), false);
});
