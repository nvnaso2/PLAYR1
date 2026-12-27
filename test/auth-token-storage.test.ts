import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTH_TOKEN_KEY,
  isExplicitInvalidAuthResponse,
  isMissingAuthResponse,
  persistAuthToken,
  removeAuthToken,
  restoreAuthToken,
  type AuthTokenStore,
} from "../client/src/lib/auth-token-storage";

function makeBrowserStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
}

function makePersistentStore(initialToken: string | null = null) {
  let token = initialToken;
  const store: AuthTokenStore = {
    async get() {
      return token;
    },
    async set(value) {
      token = value;
    },
    async remove() {
      token = null;
    },
  };
  return { store, read: () => token };
}

test("native credentials restore before a fresh app instance starts requests", async () => {
  const native = makePersistentStore();
  const firstAppStorage = makeBrowserStorage();
  await persistAuthToken(firstAppStorage, native.store, "saved-token");

  const restartedAppStorage = makeBrowserStorage();
  await restoreAuthToken(restartedAppStorage, native.store);

  assert.equal(restartedAppStorage.getItem(AUTH_TOKEN_KEY), "saved-token");
});

test("native startup migrates a token saved by an older app version", async () => {
  const browserStorage = makeBrowserStorage({ [AUTH_TOKEN_KEY]: "legacy-token" });
  const native = makePersistentStore();

  await restoreAuthToken(browserStorage, native.store);

  assert.equal(native.read(), "legacy-token");
  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), "legacy-token");
});

test("explicit logout removes native and browser credentials", async () => {
  const browserStorage = makeBrowserStorage();
  const native = makePersistentStore();
  await persistAuthToken(browserStorage, native.store, "saved-token");

  await removeAuthToken(browserStorage, native.store);

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
  assert.equal(native.read(), null);
});

test("a fresh account has no restored token", async () => {
  const browserStorage = makeBrowserStorage();
  const native = makePersistentStore();

  await restoreAuthToken(browserStorage, native.store);

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
});

test("only a structured invalid-token response ends an auth session", () => {
  assert.equal(isExplicitInvalidAuthResponse({ code: "AUTH_TOKEN_INVALID" }), true);
  assert.equal(isExplicitInvalidAuthResponse({ message: "Unauthorized" }), false);
  assert.equal(isExplicitInvalidAuthResponse({ code: "OTHER_401" }), false);
  assert.equal(isExplicitInvalidAuthResponse(null), false);
});

test("only a structured missing-token response counts as a signed-out visitor", () => {
  assert.equal(isMissingAuthResponse({ code: "AUTH_REQUIRED" }), true);
  assert.equal(isMissingAuthResponse({ message: "Unauthorized" }), false);
  assert.equal(isMissingAuthResponse({ code: "OTHER_401" }), false);
});
