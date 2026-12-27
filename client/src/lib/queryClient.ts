import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import {
  AUTH_TOKEN_KEY,
  isExplicitInvalidAuthResponse,
  isMissingAuthResponse,
  persistAuthToken,
  removeAuthToken,
  restoreAuthToken,
} from "./auth-token-storage";

const NATIVE_API_BASE = import.meta.env.VITE_NATIVE_API_BASE_URL || "https://PLAYR1Basketball.replit.app";

const nativeTokenStore = {
  async get() {
    return (await Preferences.get({ key: AUTH_TOKEN_KEY })).value;
  },
  async set(token: string) {
    await Preferences.set({ key: AUTH_TOKEN_KEY, value: token });
  },
  async remove() {
    await Preferences.remove({ key: AUTH_TOKEN_KEY });
  },
};
let authCredentialGeneration = 0;

function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.protocol === "capacitor:" || window.location.protocol === "ionic:";
}

function getApiBase(): string {
  return isNativeApp() ? NATIVE_API_BASE : (import.meta.env.VITE_API_BASE_URL || "");
}

export async function initializeAuthToken(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await restoreAuthToken(localStorage, nativeTokenStore);
  } catch (error) {
    // Keep any compatible localStorage credential if native storage is unavailable.
    console.error("Could not restore the native sign-in credential:", error);
  }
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
  queryClient.clear();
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
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
