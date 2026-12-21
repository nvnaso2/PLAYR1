import { useState, useEffect, useCallback } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { apiRequest } from "@/lib/queryClient";

const isNative = Capacitor.isNativePlatform();
const nativePlatform = isNative ? Capacitor.getPlatform() : null;

type PushEnvironmentPlugin = {
  getEnvironment(): Promise<{ environment: string }>;
};

const PushEnvironment = registerPlugin<PushEnvironmentPlugin>("PushEnvironment");

export type PushDeviceStatus = {
  platform: string;
  token?: string;
  endpoint?: string;
  apnsEnvironment: "development" | "production" | null;
  oneSignalSubscriptionId?: string | null;
};

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deviceStatus, setDeviceStatus] = useState<PushDeviceStatus | null>(null);

  useEffect(() => {
    if (isNative) {
      void checkNativeSubscription();
    } else {
      const supported = "serviceWorker" in navigator && "PushManager" in window;
      setIsSupported(supported);
      if (supported) {
        checkWebSubscription();
      } else {
        setIsLoading(false);
        setDeviceStatus({ platform: "web", apnsEnvironment: null });
      }
    }
  }, []);

  async function checkNativeSubscription() {
    try {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      const result = await PushNotifications.checkPermissions();
      setIsSupported(true);
      if (result.receive === "granted") {
        try {
          setDeviceStatus(await registerNativeDevice(setDeviceStatus));
          setIsSubscribed(true);
          setError(null);
        } catch (error) {
          setIsSubscribed(false);
          setError(getPushErrorMessage(error));
          setDeviceStatus((current) => current ?? {
            platform: nativePlatform || "native",
            apnsEnvironment: null,
          });
        }
      } else {
        setIsSubscribed(false);
        setDeviceStatus({
          platform: nativePlatform || "native",
          apnsEnvironment: null,
        });
      }
    } catch {
      setIsSupported(false);
      setDeviceStatus({
        platform: nativePlatform || "native",
        apnsEnvironment: null,
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function checkWebSubscription() {
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        setIsSubscribed(!!sub);
        setDeviceStatus({
          platform: "web",
          endpoint: sub?.endpoint,
          apnsEnvironment: null,
        });
      } else {
        setDeviceStatus({ platform: "web", apnsEnvironment: null });
      }
    } catch (e) {
      console.error("Error checking push subscription:", e);
    } finally {
      setIsLoading(false);
    }
  }

  const subscribe = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      if (isNative) {
        return await subscribeNative();
      } else {
        return await subscribeWeb();
      }
    } catch (e) {
      console.error("Error subscribing to push:", e);
      setError(getPushErrorMessage(e));
      setIsLoading(false);
      return false;
    }
  }, []);

  async function subscribeNative() {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const result = await PushNotifications.requestPermissions();
    if (result.receive !== "granted") {
      setError("Allow push notifications in your device settings, then try again.");
      setIsLoading(false);
      return false;
    }
    setDeviceStatus(await registerNativeDevice(setDeviceStatus));
    setIsSubscribed(true);
    setError(null);
    setIsLoading(false);
    return true;
  }

  async function subscribeWeb() {
    if (!window.isSecureContext) {
      throw new Error("Push notifications require a secure browser connection.");
    }

    // Ask immediately while the click still has user activation. Waiting for
    // service-worker setup or a network request first can make browsers ignore
    // the permission prompt and leave the button appearing to do nothing.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setError(
        permission === "denied"
          ? "Browser notifications are blocked for this site. Allow notifications in the browser address-bar settings, then try again."
          : "Notification permission was not granted.",
      );
      setIsLoading(false);
      return false;
    }

    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const res = await fetch("/api/push/vapid-key");
    if (!res.ok) throw new Error("VAPID key not available");
    const { publicKey } = await res.json();
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    const subJson = sub.toJSON();
    await apiRequest("POST", "/api/push/subscribe", {
      endpoint: subJson.endpoint,
      keys: { p256dh: subJson.keys?.p256dh, auth: subJson.keys?.auth },
    });
    setDeviceStatus({
      platform: "web",
      endpoint: subJson.endpoint,
      apnsEnvironment: null,
    });
    setIsSubscribed(true);
    setError(null);
    setIsLoading(false);
    return true;
  }

  const unsubscribe = useCallback(async () => {
    try {
      setIsLoading(true);
      if (isNative) {
        const { PushNotifications } = await import("@capacitor/push-notifications");
        await PushNotifications.removeAllListeners();
        setIsSubscribed(false);
      } else {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        if (reg) {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await apiRequest("DELETE", "/api/push/unsubscribe", { endpoint: sub.endpoint });
            await sub.unsubscribe();
          }
        }
        setIsSubscribed(false);
        setDeviceStatus({ platform: "web", apnsEnvironment: null });
      }
      setIsLoading(false);
      return true;
    } catch (e) {
      console.error("Error unsubscribing from push:", e);
      setIsLoading(false);
      return false;
    }
  }, []);

  return { isSupported, isSubscribed, isLoading, error, deviceStatus, subscribe, unsubscribe };
}

function getPushErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "Browser notifications are blocked for this site. Allow notifications in the browser address-bar settings, then try again.";
    }
    if (error.name === "InvalidStateError") {
      return "This browser already has a stale push subscription. Refresh the page and try again.";
    }
    if (error.name === "AbortError") {
      return "The browser cancelled the notification request. Try enabling notifications again.";
    }
  }
  if (error instanceof Error && error.message) {
    if (error.message.includes("VAPID")) {
      return "Push notifications are not configured for this environment yet.";
    }
    if (error.message.includes("OneSignal")) {
      return "OneSignal could not register this device. Check the App ID and push setup, then try again.";
    }
    return error.message;
  }
  return "Push notifications could not be enabled. Check the browser permission and try again.";
}

async function registerNativeDevice(
  onDeviceDetected?: (device: PushDeviceStatus) => void,
): Promise<PushDeviceStatus> {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let registrationHandle: { remove: () => Promise<void> } | undefined;
  let errorHandle: { remove: () => Promise<void> } | undefined;
  let timeout: number | undefined;
  let resolveToken!: (value: string) => void;
  let rejectToken!: (error: Error) => void;
  const tokenPromise = new Promise<string>((resolve, reject) => {
    resolveToken = resolve;
    rejectToken = reject;
  });

  try {
    registrationHandle = await PushNotifications.addListener("registration", (token) => {
      resolveToken(token.value);
    });
    errorHandle = await PushNotifications.addListener("registrationError", () => {
      rejectToken(new Error("The device could not register for push notifications."));
    });
    timeout = window.setTimeout(() => {
      rejectToken(new Error("The device took too long to register for push notifications."));
    }, 15000);
    await PushNotifications.register();
    const token = await tokenPromise;
    const platform = nativePlatform || "ios";
    let apnsEnvironment: "development" | "production" | null = null;
    onDeviceDetected?.({ token, platform, apnsEnvironment });
    if (platform === "ios") {
      const environmentResult = await PushEnvironment.getEnvironment();
      if (environmentResult.environment !== "development" && environmentResult.environment !== "production") {
        throw new Error("Could not read this iPhone build’s APNs environment. Rebuild the iOS app and try again.");
      }
      apnsEnvironment = environmentResult.environment;
    }
    onDeviceDetected?.({ token, platform, apnsEnvironment });
    const response = await apiRequest("POST", "/api/push/native-token", {
      token,
      platform,
      apnsEnvironment,
    });
    const registration = await response.json() as { subscriptionId?: string | null };
    const device = {
      token,
      platform,
      apnsEnvironment,
      oneSignalSubscriptionId: registration.subscriptionId ?? null,
    };
    onDeviceDetected?.(device);
    return device;
  } finally {
    if (timeout !== undefined) window.clearTimeout(timeout);
    await registrationHandle?.remove();
    await errorHandle?.remove();
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
