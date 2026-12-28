import { dehydrate, hydrate, QueryClient, QueryFunction } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { isPersistableQueryKey, isPersistedQueryCacheFresh } from "./query-cache-policy";
import {
  AUTH_TOKEN_KEY,
  isExplicitInvalidAuthResponse,
  isMissingAuthResponse,
  NATIVE_AUTH_STORAGE_TIMEOUT_MS,
  persistAuthToken,
  removeAuthToken,
  restoreAuthToken,
  withTimeout,
} from "./auth-token-storage";

const NATIVE_API_BASE = import.meta.env.VITE_NATIVE_API_BASE_URL || "https://PLAYR1Basketball.replit.app";
const QUERY_CACHE_VERSION = 1;
const QUERY_CACHE_STORAGE_KEY = `playr1-query-cache-v${QUERY_CACHE_VERSION}`;

let authCredentialGeneration = 0;
let authTokenInitialization: Promise<void> = Promise.resolve();

function reconcileNativeCredential(): void {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const correction = token
      ? Preferences.set({ key: AUTH_TOKEN_KEY, value: token })
      : Preferences.remove({ key: AUTH_TOKEN_KEY });
    void withTimeout(correction, NATIVE_AUTH_STORAGE_TIMEOUT_MS).catch(() => undefined);
  } catch {
    // The browser mirror remains the app's usable credential source.
  }
}

function runNativeCredentialWrite(operation: Promise<void>, generation: number): Promise<void> {
  // A timed-out plugin call cannot be cancelled. If it later finishes after a
  // newer sign-in or logout, restore the current browser mirror to native storage.
  void operation.then(() => {
    if (generation !== authCredentialGeneration) reconcileNativeCredential();
  }).catch(() => undefined);
  return withTimeout(operation, NATIVE_AUTH_STORAGE_TIMEOUT_MS);
}

const nativeTokenStore = {
  async get() {
    return withTimeout(
      Preferences.get({ key: AUTH_TOKEN_KEY }).then((result) => result.value),
      NATIVE_AUTH_STORAGE_TIMEOUT_MS,
    );
  },
  set(token: string) {
    const generation = authCredentialGeneration;
    return runNativeCredentialWrite(
      Preferences.set({ key: AUTH_TOKEN_KEY, value: token }),
      generation,
    );
  },
  remove() {
    const generation = authCredentialGeneration;
    return runNativeCredentialWrite(Preferences.remove({ key: AUTH_TOKEN_KEY }), generation);
  },
};

function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "capacitor:" || window.location.protocol === "ionic:";
}

function getApiBase(): string {
  return isNativeApp() ? NATIVE_API_BASE : (import.meta.env.VITE_API_BASE_URL || "");
}

export function initializeAuthToken(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    authTokenInitialization = Promise.resolve();
    return authTokenInitialization;
  }
  const generation = authCredentialGeneration;
  authTokenInitialization = restoreAuthToken(
    localStorage,
    nativeTokenStore,
    () => generation === authCredentialGeneration,
  ).catch((error) => {
    // Keep any compatible localStorage credential if native storage is unavailable.
    console.error("Could not restore the native sign-in credential:", error);
  });
  return authTokenInitialization;
}

export async function storeAuthToken(token: string): Promise<void> {
  authCredentialGeneration += 1;
  if (Capacitor.isNativePlatform()) {
    await persistAuthToken(localStorage, nativeTokenStore, token);
  } else {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

export async function clearAuthToken(): Promise<void> {
  authCredentialGeneration += 1;
  if (Capacitor.isNativePlatform()) {
    await removeAuthToken(localStorage, nativeTokenStore);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

let persistenceTimer: ReturnType<typeof setTimeout> | undefined;
let isRestoringQueryCache = false;
let persistenceSubscriptionInstalled = false;
let isClearingQueryCache = false;

function removePersistedQueryCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
  } catch (error) {
    console.warn("Could not clear the persisted query cache:", error);
  }
}

function persistQueryCache(): void {
  if (typeof window === "undefined" || isRestoringQueryCache) return;
  try {
    const clientState = dehydrate(queryClient, {
      shouldDehydrateQuery: (query) =>
        query.state.status === "success" && isPersistableQueryKey(query.queryKey, query.state.data),
    });
    window.localStorage.setItem(QUERY_CACHE_STORAGE_KEY, JSON.stringify({
      version: QUERY_CACHE_VERSION,
      timestamp: Date.now(),
      clientState,
    }));
  } catch (error) {
    console.warn("Could not persist the query cache. Check available browser storage.", error);
  }
}

export async function restoreQueryCache(): Promise<void> {
  if (typeof window === "undefined") return;
  isRestoringQueryCache = true;
  try {
    const serialized = window.localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
    if (!serialized) return;
    const persisted = JSON.parse(serialized) as {
      version?: number;
      timestamp?: number;
      clientState?: Parameters<typeof hydrate>[1];
    };
    if (
      persisted.version !== QUERY_CACHE_VERSION
      || !isPersistedQueryCacheFresh(Number(persisted.timestamp))
      || !persisted.clientState
    ) {
      removePersistedQueryCache();
      return;
    }
    hydrate(queryClient, persisted.clientState);
  } catch (error) {
    removePersistedQueryCache();
    console.warn("Could not restore the persisted query cache:", error);
  } finally {
    isRestoringQueryCache = false;
    if (!persistenceSubscriptionInstalled) {
      persistenceSubscriptionInstalled = true;
      queryClient.getQueryCache().subscribe(() => {
        if (isRestoringQueryCache || isClearingQueryCache) return;
        if (persistenceTimer) clearTimeout(persistenceTimer);
        persistenceTimer = setTimeout(persistQueryCache, 300);
      });
    }
  }
}

export function clearQueryCache(): void {
  isClearingQueryCache = true;
  if (persistenceTimer) {
    clearTimeout(persistenceTimer);
    persistenceTimer = undefined;
  }
  queryClient.clear();
  removePersistedQueryCache();
  isClearingQueryCache = false;
}

export function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) return { Authorization: `Bearer ${token}` };
  return {};
}

export function buildUrl(url: string): string {
  if (url.startsWith("http")) return url;
  return `${getApiBase()}${url}`;
}

/**
 * Compute the start-of-period timestamp (epoch ms) in the user's local
 * timezone. Stats endpoints accept this so "today / this week / this month"
 * boundaries roll over at the user's midnight rather than UTC midnight.
 */
export function periodStartTs(period: string = "weekly"): number {
  const now = new Date();
  const d = new Date(now);
  switch (period) {
    case "daily":
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "weekly":
      d.setDate(d.getDate() - 7);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "monthly":
      d.setMonth(d.getMonth() - 1);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    case "annual":
      d.setFullYear(d.getFullYear() - 1);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    default:
      d.setDate(d.getDate() - 7);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
  }
}

/** Build a stats URL with period + local-tz startTs auto-appended. */
export function statsUrl(path: string, period: string = "weekly"): string {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}period=${encodeURIComponent(period)}&startTs=${periodStartTs(period)}`;
}

export async function nativeFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const requestGeneration = authCredentialGeneration;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers as Record<string, string> || {}),
  };
  const response = await fetch(buildUrl(url), { credentials: "include", ...options, headers });
  await processAuthResponse(response, requestGeneration);
  return response;
}

async function endInvalidAuthSession(): Promise<void> {
  await clearAuthToken();
  clearQueryCache();
  if (typeof window !== "undefined" && window.location.pathname !== "/auth") {
    window.location.assign("/auth");
  }
}

async function processAuthResponse(res: Response, requestGeneration: number): Promise<void> {
  const refreshedToken = res.headers.get("X-Auth-Token");
  if (refreshedToken && requestGeneration === authCredentialGeneration) {
    await storeAuthToken(refreshedToken);
  }

  if (res.status !== 401) return;
  const payload = await res.clone().json().catch(() => null);
  if (isExplicitInvalidAuthResponse(payload)) {
    await endInvalidAuthSession();
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

/**
 * Convert a relative /objects/... path to an absolute URL on iOS native,
 * where WKWebView can struggle with relative src attributes for media elements.
 */
export function getObjectUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  const rel = path.startsWith("/objects/") ? path : `/objects/${path.replace(/^\//, "")}`;
  if (Capacitor.isNativePlatform()) return `${getApiBase()}${rel}`;
  return rel;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  options?: { signal?: AbortSignal },
): Promise<Response> {
  const requestGeneration = authCredentialGeneration;
  const res = await fetch(buildUrl(url), {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...getAuthHeaders(),
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
    signal: options?.signal,
  });

  await processAuthResponse(res, requestGeneration);
  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    if (queryKey[0] === "/api/auth/user") await authTokenInitialization;
    const url = buildUrl(queryKey.join("/") as string);
    const requestGeneration = authCredentialGeneration;
    const res = await fetch(url, {
      credentials: "include",
      headers: getAuthHeaders(),
    });

    await processAuthResponse(res, requestGeneration);
    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      const payload = await res.clone().json().catch(() => null);
      if (isMissingAuthResponse(payload)) return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: true,
      refetchOnMount: true,
      refetchOnReconnect: true,
      staleTime: 5 * 60 * 1000,
      gcTime: 7 * 24 * 60 * 60 * 1000,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

queryClient.setQueryDefaults(["/api/drills"], {
  // Query defaults use prefix matching; keep drill metrics/details on the
  // five-minute default while the full catalog gets its longer freshness.
  staleTime: (query) => query.queryKey.length === 1 ? 60 * 60 * 1000 : 5 * 60 * 1000,
});
queryClient.setQueryDefaults(["/api/drills/featured"], { staleTime: 24 * 60 * 60 * 1000 });
queryClient.setQueryDefaults(["/api/workouts/handlz"], { staleTime: 24 * 60 * 60 * 1000 });
