import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTH_LOGOUT_MARKER_KEY,
  AUTH_TOKEN_KEY,
  isExplicitInvalidAuthResponse,
  isMissingAuthResponse,
  persistAuthToken,
  removeAuthToken,
  restoreAuthToken,
  withTimeout,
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

test("a pending logout marker prevents stale native credentials from restoring", async () => {
  const browserStorage = makeBrowserStorage({ [AUTH_LOGOUT_MARKER_KEY]: "1" });
  const native = makePersistentStore("stale-native-token");

  await restoreAuthToken(browserStorage, native.store);

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
  assert.equal(browserStorage.getItem(AUTH_LOGOUT_MARKER_KEY), null);
  assert.equal(native.read(), null);
});

test("a delayed native read times out and retains the browser credential mirror", async () => {
  const browserStorage = makeBrowserStorage({ [AUTH_TOKEN_KEY]: "browser-token" });
  const native: AuthTokenStore = {
    get: () => new Promise<string | null>(() => undefined),
    async set() {},
    async remove() {},
  };

  await restoreAuthToken(browserStorage, {
    ...native,
    get: () => withTimeout(native.get(), 10),
  });

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), "browser-token");
});

test("delayed native writes and removals leave the browser mirror immediately usable", async () => {
  const browserStorage = makeBrowserStorage();
  const neverSettles: AuthTokenStore = {
    get: () => new Promise<string | null>(() => undefined),
    set: () => new Promise<void>(() => undefined),
    remove: () => new Promise<void>(() => undefined),
  };
  const boundedNative: AuthTokenStore = {
    get: () => withTimeout(neverSettles.get(), 10),
    set: (token) => withTimeout(neverSettles.set(token), 10),
    remove: () => withTimeout(neverSettles.remove(), 10),
  };

  await persistAuthToken(browserStorage, boundedNative, "browser-token");
  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), "browser-token");

  await removeAuthToken(browserStorage, boundedNative);
  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
  assert.equal(browserStorage.getItem(AUTH_LOGOUT_MARKER_KEY), "1");
});

test("a rejected native read falls back to the browser credential mirror", async () => {
  const browserStorage = makeBrowserStorage({ [AUTH_TOKEN_KEY]: "browser-token" });
  const native: AuthTokenStore = {
    async get() {
      throw new Error("Preferences unavailable");
    },
    async set() {
      throw new Error("Preferences unavailable");
    },
    async remove() {
      throw new Error("Preferences unavailable");
    },
  };

  await restoreAuthToken(browserStorage, native);
  await persistAuthToken(browserStorage, native, "new-token");
  await removeAuthToken(browserStorage, native);

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
});

test("late native restoration cannot overwrite a newer credential or explicit logout", async () => {
  let releaseNativeRead!: (token: string | null) => void;
  const native: AuthTokenStore = {
    get: () => new Promise<string | null>((resolve) => {
      releaseNativeRead = resolve;
    }),
    async set() {},
    async remove() {},
  };

  const browserStorage = makeBrowserStorage();
  let generation = 0;
  const restore = restoreAuthToken(browserStorage, native, () => generation === 0);
  generation += 1;
  await persistAuthToken(browserStorage, makePersistentStore().store, "new-sign-in");
  releaseNativeRead("old-native-token");
  await restore;
  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), "new-sign-in");

  const logoutStorage = makeBrowserStorage();
  generation = 0;
  const lateRestore = restoreAuthToken(logoutStorage, native, () => generation === 0);
  generation += 1;
  await removeAuthToken(logoutStorage, makePersistentStore("old-native-token").store);
  releaseNativeRead("old-native-token");
  await lateRestore;
  assert.equal(logoutStorage.getItem(AUTH_TOKEN_KEY), null);
});

test("native writes reject after the configured deadline", async () => {
  await assert.rejects(
    withTimeout(new Promise<void>(() => undefined), 10),
    /timed out/,
  );
});

test("explicit logout removes native and browser credentials", async () => {
  const browserStorage = makeBrowserStorage();
  const native = makePersistentStore();
  await persistAuthToken(browserStorage, native.store, "saved-token");

  await removeAuthToken(browserStorage, native.store);

  assert.equal(browserStorage.getItem(AUTH_TOKEN_KEY), null);
  assert.equal(browserStorage.getItem(AUTH_LOGOUT_MARKER_KEY), "1");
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
