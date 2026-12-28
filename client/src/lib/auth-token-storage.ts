export const AUTH_TOKEN_KEY = "playr1_auth_token";
export const AUTH_LOGOUT_MARKER_KEY = "playr1_auth_logout_pending";

export interface AuthTokenStore {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  remove(): Promise<void>;
}

export const NATIVE_AUTH_STORAGE_TIMEOUT_MS = 1_500;

export function withTimeout<T>(
  operation: Promise<T>,
  timeoutMs = NATIVE_AUTH_STORAGE_TIMEOUT_MS,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Native credential storage timed out")), timeoutMs);
    operation.then(
      (value) => {
        clearTimeout(timeout);
        resolve(value);
      },
      (error) => {
        clearTimeout(timeout);
        reject(error);
      },
    );
  });
}

export function isExplicitInvalidAuthResponse(payload: unknown): boolean {
  return Boolean(
    payload
    && typeof payload === "object"
    && "code" in payload
    && payload.code === "AUTH_TOKEN_INVALID",
  );
}

export function isMissingAuthResponse(payload: unknown): boolean {
  return Boolean(
    payload
    && typeof payload === "object"
    && "code" in payload
    && payload.code === "AUTH_REQUIRED",
  );
}

export async function restoreAuthToken(
  browserStorage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  nativeStorage: AuthTokenStore,
  isCurrent: () => boolean = () => true,
): Promise<void> {
  if (browserStorage.getItem(AUTH_LOGOUT_MARKER_KEY)) {
    try {
      await nativeStorage.remove();
      if (isCurrent()) browserStorage.removeItem(AUTH_LOGOUT_MARKER_KEY);
    } catch {
      // Keep the marker so a stale native token cannot restore after a restart.
    }
    return;
  }

  let nativeToken: string | null = null;
  try {
    nativeToken = await nativeStorage.get();
  } catch {
    // The browser mirror remains usable if the native plugin is missing or slow.
    return;
  }
  if (!isCurrent()) return;

  if (nativeToken) {
    browserStorage.setItem(AUTH_TOKEN_KEY, nativeToken);
    return;
  }

  // Migrate credentials written by older native app versions.
  const legacyToken = browserStorage.getItem(AUTH_TOKEN_KEY);
  if (legacyToken && isCurrent()) {
    // Migration is best-effort and must not hold up the first authenticated
    // request; localStorage already contains the usable credential.
    try {
      void nativeStorage.set(legacyToken).catch(() => undefined);
    } catch {
      // The browser mirror remains authoritative when the plugin is unavailable.
    }
  }
}

export async function persistAuthToken(
  browserStorage: Pick<Storage, "setItem" | "removeItem">,
  nativeStorage: AuthTokenStore,
  token: string,
): Promise<void> {
  browserStorage.removeItem(AUTH_LOGOUT_MARKER_KEY);
  browserStorage.setItem(AUTH_TOKEN_KEY, token);
  try {
    await nativeStorage.set(token);
  } catch {
    // Keep sign-in working with the browser credential mirror.
  }
}

export async function removeAuthToken(
  browserStorage: Pick<Storage, "removeItem" | "setItem">,
  nativeStorage: AuthTokenStore,
): Promise<void> {
  browserStorage.setItem(AUTH_LOGOUT_MARKER_KEY, "1");
  browserStorage.removeItem(AUTH_TOKEN_KEY);
  try {
    await nativeStorage.remove();
  } catch {
    // The browser mirror is cleared immediately; a native failure must not block logout.
  }
}
