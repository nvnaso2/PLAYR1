export const QUERY_CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const NEVER_PERSIST_QUERY_KEY = /(?:^|[/_.-])(auth|billing|payment|payments|purchase|purchases|stripe|checkout|token|secret|session|support|messages|coach-p|journal|upload|search|three-for-three)(?:$|[/_.-])/i;
const SENSITIVE_RESPONSE_FIELD = /^(subscription|stripe|billing|payment|purchase|checkout|revenuecat|entitlements?)/i;

function containsSensitiveResponseField(value: unknown, seen = new Set<object>(), depth = 0): boolean {
  if (!value || typeof value !== "object" || depth > 32 || seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.some((item) => containsSensitiveResponseField(item, seen, depth + 1));
  }
  return Object.entries(value).some(([key, nestedValue]) =>
    SENSITIVE_RESPONSE_FIELD.test(key)
    || containsSensitiveResponseField(nestedValue, seen, depth + 1),
  );
}

export function isPersistableQueryKey(queryKey: readonly unknown[], data?: unknown): boolean {
  const endpoint = queryKey[0];
  if (typeof endpoint !== "string" || !endpoint.startsWith("/api/")) return false;

  // Search text, credentials, billing state, conversations, and other highly
  // sensitive or fast-changing data should never be written to local storage.
  const serializedKey = queryKey.map((part) => String(part)).join("/");
  return !NEVER_PERSIST_QUERY_KEY.test(serializedKey) && !containsSensitiveResponseField(data);
}

export function isPersistedQueryCacheFresh(timestamp: number, now = Date.now()): boolean {
  return Number.isFinite(timestamp) && timestamp > 0 && now - timestamp <= QUERY_CACHE_MAX_AGE;
}
