export const AUTH_TOKEN_TTL_SECONDS = 90 * 24 * 60 * 60;
export const AUTH_TOKEN_TTL_MS = AUTH_TOKEN_TTL_SECONDS * 1000;
export const AUTH_TOKEN_REFRESH_INTERVAL_SECONDS = 24 * 60 * 60;
export const INVALID_AUTH_TOKEN_CODE = "AUTH_TOKEN_INVALID";
export const AUTH_REQUIRED_CODE = "AUTH_REQUIRED";

export function shouldRefreshAuthToken(
  issuedAtSeconds: number | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  return typeof issuedAtSeconds === "number"
    && Number.isFinite(issuedAtSeconds)
    && nowSeconds - issuedAtSeconds >= AUTH_TOKEN_REFRESH_INTERVAL_SECONDS;
}

export function isAuthTokenExpired(
  expiresAtSeconds: number | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  return typeof expiresAtSeconds !== "number" || expiresAtSeconds <= nowSeconds;
}

export function invalidAuthTokenResponse() {
  return {
    code: INVALID_AUTH_TOKEN_CODE,
    message: "Your sign-in has expired. Please sign in again.",
  };
}
