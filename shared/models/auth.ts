import { sql } from "drizzle-orm";
import { boolean, index, jsonb, pgTable, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  passwordHash: varchar("password_hash"),
  passwordResetToken: varchar("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  role: varchar("role").default("player"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionPlan: varchar("subscription_plan").default("free"),
  subscriptionStatus: varchar("subscription_status").default("free"),
  subscriptionPriceInterval: varchar("subscription_price_interval"),
  subscriptionCurrentPeriodEnd: timestamp("subscription_current_period_end"),
  subscriptionCancelAtPeriodEnd: boolean("subscription_cancel_at_period_end").default(false),
  revenuecatProActive: boolean("revenuecat_pro_active").notNull().default(false),
  revenuecatProExpiresAt: timestamp("revenuecat_pro_expires_at"),
  threeForThreeProExpiresAt: timestamp("three_for_three_pro_expires_at"),
  revenuecatProWillRenew: boolean("revenuecat_pro_will_renew"),
  revenuecatProProductId: varchar("revenuecat_pro_product_id"),
  revenuecatProStore: varchar("revenuecat_pro_store"),
  revenuecatProEnvironment: varchar("revenuecat_pro_environment"),
  revenuecatLastEventAt: timestamp("revenuecat_last_event_at"),
  coachPUnlimited: boolean("coach_p_unlimited").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const authProviderIdentities = pgTable(
  "auth_provider_identities",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: varchar("provider").$type<"google" | "apple">().notNull(),
    providerUserId: varchar("provider_user_id").notNull(),
    email: varchar("email"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("auth_provider_identity_subject_uidx").on(table.provider, table.providerUserId),
    uniqueIndex("auth_provider_identity_user_provider_uidx").on(table.userId, table.provider),
    index("auth_provider_identity_user_idx").on(table.userId),
  ],
);

export const authOAuthLoginStates = pgTable(
  "auth_oauth_login_states",
  {
    stateHash: varchar("state_hash").primaryKey(),
    provider: varchar("provider").$type<"google" | "apple">().notNull(),
    clientType: varchar("client_type").$type<"web" | "native">().notNull(),
    nonce: varchar("nonce").notNull(),
    providerCodeVerifier: varchar("provider_code_verifier"),
    nativeCodeChallenge: varchar("native_code_challenge"),
    redirectUri: varchar("redirect_uri", { length: 2048 }).notNull(),
    returnTo: varchar("return_to", { length: 2048 }).notNull().default("/"),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("auth_oauth_login_states_expiry_idx").on(table.expiresAt)],
);

export const authOAuthCallbackCodes = pgTable(
  "auth_oauth_callback_codes",
  {
    codeHash: varchar("code_hash").primaryKey(),
    stateHash: varchar("state_hash").notNull(),
    userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    nativeCodeChallenge: varchar("native_code_challenge").notNull(),
    returnTo: varchar("return_to", { length: 2048 }).notNull().default("/"),
    isNewAccount: boolean("is_new_account").notNull().default(false),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("auth_oauth_callback_codes_expiry_idx").on(table.expiresAt)],
);

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
