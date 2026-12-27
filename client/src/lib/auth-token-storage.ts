export const AUTH_TOKEN_KEY = "playr1_auth_token";

export interface AuthTokenStore {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  remove(): Promise<void>;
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
  browserStorage: Pick<Storage, "getItem" | "setItem">,
  nativeStorage: AuthTokenStore,
): Promise<void> {
  const nativeToken = await nativeStorage.get();
  if (nativeToken) {
    browserStorage.setItem(AUTH_TOKEN_KEY, nativeToken);
    return;
  }

  // Migrate credentials written by older native app versions.
  const legacyToken = browserStorage.getItem(AUTH_TOKEN_KEY);
  if (legacyToken) await nativeStorage.set(legacyToken);
}

export async function persistAuthToken(
  browserStorage: Pick<Storage, "setItem">,
  nativeStorage: AuthTokenStore,
  token: string,
): Promise<void> {
  browserStorage.setItem(AUTH_TOKEN_KEY, token);
  await nativeStorage.set(token);
}

export async function removeAuthToken(
  browserStorage: Pick<Storage, "removeItem">,
  nativeStorage: AuthTokenStore,
): Promise<void> {
  browserStorage.removeItem(AUTH_TOKEN_KEY);
  await nativeStorage.remove();
}
