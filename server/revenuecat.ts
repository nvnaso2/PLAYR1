import { createHmac, timingSafeEqual } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { eq } from "drizzle-orm";
import { users } from "@shared/models/auth";
import { db } from "./db";
import { getAppBaseUrl } from "./auth";

const PRO_ENTITLEMENT_LOOKUP_KEY = "playr1_pro";
const REVENUECAT_WEBHOOK_EVENTS = [
  "initial_purchase",
  "renewal",
  "product_change",
  "cancellation",
  "billing_issue",
  "uncancellation",
  "transfer",
  "subscription_paused",
  "expiration",
  "subscription_extended",
  "temporary_entitlement_grant",
  "refund_reversed",
];

export function shouldGrantRevenueCatProAccess(input: {
  hasProEntitlement: boolean;
  eventType: string;
  expiresAt: Date | null;
  now?: number;
}) {
  const eventType = input.eventType.toLowerCase();
  return input.hasProEntitlement &&
    eventType !== "expiration" &&
    eventType !== "refund" &&
    Boolean(input.expiresAt && input.expiresAt.getTime() > (input.now ?? Date.now()));
}

function getRevenueCatConfiguration() {
  const projectId = process.env.REVENUECAT_PROJECT_ID;
  const appId = process.env.REVENUECAT_APP_ID;
  if (!projectId || !appId) {
    throw new Error("RevenueCat project configuration is missing");
  }
  return { projectId, appId };
}

function getWebhookAuthorizationHeader() {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) throw new Error("SESSION_SECRET is required for RevenueCat webhook verification");
  const token = createHmac("sha256", sessionSecret)
    .update("playr1-revenuecat-webhook:v1")
    .digest("hex");
  return `Bearer ${token}`;
}

export function isValidRevenueCatWebhookAuthorization(value: string | undefined) {
  if (!value) return false;
  const expected = Buffer.from(getWebhookAuthorizationHeader());
  const supplied = Buffer.from(value);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function ensureRevenueCatWebhook() {
  const { projectId, appId } = getRevenueCatConfiguration();
  const baseUrl = getAppBaseUrl();
  if (baseUrl.startsWith("http://localhost")) {
    throw new Error("RevenueCat webhooks require a public application URL");
  }
  const url = `${baseUrl}/api/revenuecat/webhook`;
  const environment = process.env.NODE_ENV === "production" ? "production" : "sandbox";
  const name = `PLAYR1 subscription sync (${environment})`;
  const connectors = new ReplitConnectors();
  const response = await connectors.proxy(
    "revenuecat",
    `/v2/projects/${encodeURIComponent(projectId)}/integrations/webhooks?limit=100`,
  );
  if (!response.ok) throw new Error(`RevenueCat webhook lookup failed (${response.status})`);
  const result = await response.json() as { items?: Array<Record<string, unknown>> };
  const existing = result.items?.find((item) => item.url === url);
  const payload = {
    name,
    url,
    authorization_header: getWebhookAuthorizationHeader(),
    environment,
    event_types: REVENUECAT_WEBHOOK_EVENTS,
    app_id: appId,
  };
  const writeResponse = existing?.id
    ? await connectors.proxy(
      "revenuecat",
      `/v2/projects/${encodeURIComponent(projectId)}/integrations/webhooks/${encodeURIComponent(String(existing.id))}`,
      { method: "POST", body: payload },
    )
    : await connectors.proxy(
      "revenuecat",
      `/v2/projects/${encodeURIComponent(projectId)}/integrations/webhooks`,
      { method: "POST", body: payload },
    );
  if (!writeResponse.ok) throw new Error(`RevenueCat webhook setup failed (${writeResponse.status})`);
  return { environment, url, created: !existing };
}

async function revenueCatRequest<T>(path: string): Promise<T> {
  const { projectId } = getRevenueCatConfiguration();
  const response = await new ReplitConnectors().proxy(
    "revenuecat",
    `/v2/projects/${encodeURIComponent(projectId)}${path}`,
  );
  if (!response.ok) throw new Error(`RevenueCat verification request failed (${response.status})`);
  return await response.json() as T;
}

function parseDate(value: unknown): Date | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string" && value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

function getFirstDate(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const date = parseDate(record[key]);
    if (date) return date;
  }
  return null;
}

function isProEntitlement(record: Record<string, unknown>) {
  const entitlementId = process.env.REVENUECAT_ENTITLEMENT_ID;
  const nested = record.entitlement && typeof record.entitlement === "object"
    ? record.entitlement as Record<string, unknown>
    : {};
  return [record.lookup_key, record.entitlement_id, record.id, nested.lookup_key, nested.id]
    .some((value) => value === PRO_ENTITLEMENT_LOOKUP_KEY || (entitlementId && value === entitlementId));
}

export async function refreshRevenueCatEntitlement(userId: string) {
  const search = await revenueCatRequest<{ items?: Array<Record<string, unknown>> }>(
    `/customers?search=${encodeURIComponent(userId)}&limit=10`,
  );
  const customer = search.items?.find((item) => {
    const appUserIds = Array.isArray(item.app_user_ids) ? item.app_user_ids : [];
    const hasIdentityFields = "app_user_id" in item || "original_app_user_id" in item || "app_user_ids" in item;
    return item.app_user_id === userId ||
      item.original_app_user_id === userId ||
      appUserIds.includes(userId) ||
      !hasIdentityFields;
  });
  let entitlement: Record<string, unknown> | undefined;
  if (customer?.id) {
    const active = await revenueCatRequest<{ items?: Array<Record<string, unknown>> }>(
      `/customers/${encodeURIComponent(String(customer.id))}/active_entitlements?limit=100`,
    );
    entitlement = active.items?.find(isProEntitlement);
  }

  const [existingUser] = await db.select().from(users).where(eq(users.id, userId));
  const expiresAt = entitlement
    ? getFirstDate(entitlement, "expires_at", "expiration_date", "expires_at_ms", "expiration_at_ms")
    : !customer && existingUser?.revenuecatProExpiresAt && existingUser.revenuecatProExpiresAt.getTime() > Date.now()
      ? existingUser.revenuecatProExpiresAt
      : null;
  const active = entitlement
    ? !expiresAt || expiresAt.getTime() > Date.now()
    : !customer && existingUser?.revenuecatProActive === true && Boolean(expiresAt);
  const willRenew = typeof entitlement?.will_renew === "boolean"
    ? entitlement.will_renew
    : !customer ? existingUser?.revenuecatProWillRenew ?? null : null;
  const productId = entitlement
    ? [entitlement.product_identifier, entitlement.product_id, entitlement.store_identifier]
      .find((value) => typeof value === "string") as string | undefined
    : !customer ? existingUser?.revenuecatProProductId ?? undefined : undefined;
  const store = entitlement && typeof entitlement.store === "string"
    ? entitlement.store
    : !customer ? existingUser?.revenuecatProStore ?? undefined : undefined;
  const environment = entitlement && typeof entitlement.environment === "string"
    ? entitlement.environment
    : !customer ? existingUser?.revenuecatProEnvironment ?? undefined : undefined;

  await db.update(users).set({
    revenuecatProActive: active,
    revenuecatProExpiresAt: expiresAt,
    revenuecatProWillRenew: willRenew,
    revenuecatProProductId: productId ?? null,
    revenuecatProStore: store ?? null,
    revenuecatProEnvironment: environment ?? null,
    updatedAt: new Date(),
  }).where(eq(users.id, userId));

  return { active, expiresAt };
}

export async function processRevenueCatWebhook(payload: unknown) {
  if (!payload || typeof payload !== "object") return { processed: false, reason: "invalid_payload" };
  const envelope = payload as Record<string, unknown>;
  const event = envelope.event && typeof envelope.event === "object"
    ? envelope.event as Record<string, unknown>
    : envelope;
  const appUserId = typeof event.app_user_id === "string" ? event.app_user_id : "";
  const eventType = typeof event.type === "string" ? event.type.toLowerCase() : "";
  const timestamp = parseDate(event.event_timestamp_ms) ?? parseDate(event.event_timestamp);
  if (!appUserId || !timestamp || !eventType) return { processed: false, reason: "missing_event_identity" };

  const [user] = await db.select().from(users).where(eq(users.id, appUserId));
  if (!user) return { processed: false, reason: "unknown_app_user" };
  if (user.revenuecatLastEventAt && user.revenuecatLastEventAt.getTime() > timestamp.getTime()) {
    return { processed: false, reason: "stale_event" };
  }

  const entitlementIds = Array.isArray(event.entitlement_ids) ? event.entitlement_ids : [];
  const hasProEntitlement = entitlementIds.some((value) => {
    return value === PRO_ENTITLEMENT_LOOKUP_KEY || value === process.env.REVENUECAT_ENTITLEMENT_ID;
  });
  if (!hasProEntitlement) return { processed: false, reason: "not_pro_entitlement" };
  const expiry = getFirstDate(event, "expiration_at_ms", "expiration_at");
  const gracePeriodExpiry = getFirstDate(event, "grace_period_expiration_at_ms", "grace_period_expiration_at");
  const effectiveExpiry = [expiry, gracePeriodExpiry]
    .filter((value): value is Date => Boolean(value))
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
  const active = shouldGrantRevenueCatProAccess({
    hasProEntitlement,
    eventType,
    expiresAt: effectiveExpiry,
  });
  const willRenew = typeof event.will_renew === "boolean" ? event.will_renew : null;
  const productId = typeof event.product_id === "string" ? event.product_id : null;
  const store = typeof event.store === "string" ? event.store : null;
  const environment = typeof event.environment === "string" ? event.environment : null;

  await db.update(users).set({
    revenuecatProActive: active,
    revenuecatProExpiresAt: effectiveExpiry,
    revenuecatProWillRenew: willRenew,
    revenuecatProProductId: productId,
    revenuecatProStore: store,
    revenuecatProEnvironment: environment,
    revenuecatLastEventAt: timestamp,
    updatedAt: new Date(),
  }).where(eq(users.id, appUserId));

  return { processed: true, active };
}
