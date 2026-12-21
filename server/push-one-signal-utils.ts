export type OneSignalNativeSubscriptionType = "iOSPush" | "AndroidPush";

export function buildNativeSubscription(
  type: OneSignalNativeSubscriptionType,
  token: string,
  apnsEnvironment?: string | null,
) {
  return {
    type,
    token,
    enabled: true,
    ...(type === "iOSPush" && apnsEnvironment === "development" ? { test_type: 1 } : {}),
  };
}

export function extractOneSignalErrors(body: Record<string, unknown>): string[] {
  const rawErrors = body.errors;
  const errors = Array.isArray(rawErrors)
    ? rawErrors.map((error) => typeof error === "string" ? error : JSON.stringify(error) ?? String(error))
    : typeof rawErrors === "string"
      ? [rawErrors]
      : [];
  if (errors.length > 0) return errors.map((error) => error.slice(0, 500));
  const message = body.message ?? body.error;
  if (typeof message === "string" && message) return [message.slice(0, 500)];
  if (message && typeof message === "object") {
    const nestedMessage = (message as Record<string, unknown>).message;
    if (typeof nestedMessage === "string" && nestedMessage) return [nestedMessage.slice(0, 500)];
    return [JSON.stringify(message).slice(0, 500)];
  }
  return [];
}

export function interpretOneSignalNotificationResponse(body: Record<string, unknown>) {
  if (typeof body.id === "string" && body.id) {
    return {
      result: "sent" as const,
      notificationId: body.id,
      errors: [] as string[],
    };
  }
  const errors = extractOneSignalErrors(body);
  return {
    result: "no_subscription" as const,
    errors: errors.length > 0
      ? errors
      : ["OneSignal did not create a notification ID; no subscribed device matched this account."],
  };
}
