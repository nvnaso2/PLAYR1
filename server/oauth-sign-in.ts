import crypto, { type JsonWebKey as NodeJsonWebKey } from "crypto";
import type { Express, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { CodeChallengeMethod, OAuth2Client } from "google-auth-library";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import {
  authOAuthCallbackCodes,
  authOAuthLoginStates,
  authProviderIdentities,
  playerSetupProfiles,
  users,
} from "@shared/schema";
import { db } from "./db";
import { setAuthSession } from "./auth";
import { createPkceChallenge, createPkceVerifier, getOAuthSignInNextPath, hashOAuthValue, safeAuthReturnTo } from "./auth-oauth-utils";

type OAuthProvider = "google" | "apple";

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS_URL = `${APPLE_ISSUER}/auth/keys`;
const NATIVE_CALLBACK_URL = "playr1://auth-callback";
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const NATIVE_CODE_TTL_MS = 2 * 60 * 1000;
const PRODUCTION_ORIGIN = "https://PLAYR1Basketball.replit.app";

const startSchema = z.object({
  client: z.enum(["web", "native"]),
  returnTo: z.string().optional(),
  codeChallenge: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/).optional(),
}).strict();

const nativeExchangeSchema = z.object({
  code: z.string().min(20).max(200),
  state: z.string().min(20).max(200),
  codeVerifier: z.string().min(43).max(128).regex(/^[A-Za-z0-9._~-]+$/),
}).strict();

const appleNameSchema = z.object({
  name: z.object({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
  }).optional(),
}).passthrough();

type LoginState = typeof authOAuthLoginStates.$inferSelect;

let appleJwksCache: { expiresAt: number; keys: Record<string, any>[] } | undefined;

function authOrigin(): string {
  const override = process.env.PUBLIC_AUTH_BASE_URL;
  if (override) {
    const parsed = new URL(override);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
      throw new Error("PUBLIC_AUTH_BASE_URL must use HTTPS outside localhost");
    }
    return parsed.origin;
  }

  if (process.env.NODE_ENV === "production") return PRODUCTION_ORIGIN;
  if (process.env.REPLIT_DEV_DOMAIN) return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  if (process.env.REPLIT_DOMAINS) return `https://${process.env.REPLIT_DOMAINS.split(",")[0].trim()}`;
  return "http://localhost:5000";
}

function getRedirectUri(provider: OAuthProvider): string {
  const path = provider === "google"
    ? "/api/auth/google/sign-in/callback"
    : "/api/auth/apple/callback";
  return `${authOrigin()}${path}`;
}

function isProviderConfigured(provider: OAuthProvider): boolean {
  if (provider === "google") return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return Boolean(
    process.env.APPLE_SERVICES_ID &&
    process.env.APPLE_TEAM_ID &&
    process.env.APPLE_KEY_ID &&
    process.env.APPLE_PRIVATE_KEY,
  );
}

function getGoogleClient(redirectUri: string): OAuth2Client {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Google sign-in is not configured");
  return new OAuth2Client(clientId, clientSecret, redirectUri);
}

function base64Url(value: Buffer | string): string {
  return Buffer.from(value).toString("base64url");
}

function createAppleClientSecret(): string {
  const teamId = process.env.APPLE_TEAM_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const clientId = process.env.APPLE_SERVICES_ID;
  const privateKey = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!teamId || !keyId || !clientId || !privateKey) {
    throw new Error("Apple sign-in is not configured");
  }

  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const claims = base64Url(JSON.stringify({
    iss: teamId,
    iat: now,
    exp: now + 5 * 60,
    aud: APPLE_ISSUER,
    sub: clientId,
  }));
  const unsigned = `${header}.${claims}`;
  const signature = crypto.sign("sha256", Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url");
  return `${unsigned}.${signature}`;
}

async function getAppleJwk(kid: string): Promise<NodeJsonWebKey> {
  if (!appleJwksCache || appleJwksCache.expiresAt <= Date.now()) {
    const response = await fetch(APPLE_JWKS_URL, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) throw new Error("Could not load Apple signing keys");
    const body = await response.json() as { keys?: Record<string, any>[] };
    appleJwksCache = { keys: body.keys ?? [], expiresAt: Date.now() + 60 * 60 * 1000 };
  }
  let jwk = appleJwksCache.keys.find((key) => key.kid === kid && key.kty === "RSA");
  if (!jwk) {
    appleJwksCache = undefined;
    const response = await fetch(APPLE_JWKS_URL, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) throw new Error("Could not load Apple signing keys");
    const body = await response.json() as { keys?: Record<string, any>[] };
    appleJwksCache = { keys: body.keys ?? [], expiresAt: Date.now() + 60 * 60 * 1000 };
    jwk = appleJwksCache.keys.find((key) => key.kid === kid && key.kty === "RSA");
  }
  if (!jwk) throw new Error("Apple returned an unknown signing key");
  return jwk as NodeJsonWebKey;
}

async function verifyAppleIdentityToken(
  idToken: string,
  expectedNonce: string,
): Promise<{ subject: string; email: string | null; emailVerified: boolean }> {
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded || typeof decoded === "string" || !decoded.header.kid) {
    throw new Error("Apple returned an invalid identity token");
  }
  const jwk = await getAppleJwk(decoded.header.kid);
  const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
  const claims = jwt.verify(idToken, publicKey, {
    algorithms: ["RS256"],
    audience: process.env.APPLE_SERVICES_ID,
    issuer: APPLE_ISSUER,
  }) as JwtPayload & { email?: string; email_verified?: boolean | string; nonce?: string };
  if (!claims.sub || claims.nonce !== expectedNonce) throw new Error("Apple identity token did not match the sign-in request");

  return {
    subject: claims.sub,
    email: claims.email ? normalizeEmail(claims.email) : null,
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getAppleDisplayName(req: Request): { firstName?: string; lastName?: string } {
  const rawUser = req.body?.user;
  if (typeof rawUser !== "string") return {};
  try {
    const parsed = appleNameSchema.safeParse(JSON.parse(rawUser));
    if (!parsed.success) return {};
    return {
      firstName: parsed.data.name?.firstName?.trim() || undefined,
      lastName: parsed.data.name?.lastName?.trim() || undefined,
    };
  } catch {
    return {};
  }
}

function makeNativeCallbackUrl(values: Record<string, string>): string {
  const callback = new URL(NATIVE_CALLBACK_URL);
  for (const [key, value] of Object.entries(values)) callback.searchParams.set(key, value);
  return callback.toString();
}

function safeBrowserErrorRedirect(returnTo: string): string {
  const target = new URL("/auth", authOrigin());
  target.searchParams.set("returnTo", safeAuthReturnTo(returnTo));
  target.searchParams.set("oauthError", "provider");
  return target.toString();
}

async function createOrLinkUser(input: {
  provider: OAuthProvider;
  subject: string;
  email: string | null;
  emailVerified: boolean;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}): Promise<{ user: typeof users.$inferSelect; isNewAccount: boolean }> {
  return db.transaction(async (tx) => {
    const [linkedIdentity] = await tx.select().from(authProviderIdentities).where(and(
      eq(authProviderIdentities.provider, input.provider),
      eq(authProviderIdentities.providerUserId, input.subject),
    )).limit(1);

    if (linkedIdentity) {
      const [linkedUser] = await tx.select().from(users).where(eq(users.id, linkedIdentity.userId)).limit(1);
      if (!linkedUser) throw new Error("The linked PLAYR1 account is unavailable");
      return { user: linkedUser, isNewAccount: false };
    }

    if (!input.email || !input.emailVerified) {
      throw new Error("This provider did not return a verified email address.");
    }

    let [user] = await tx.select().from(users).where(sql`lower(${users.email}) = ${input.email}`).limit(1);
    let isNewAccount = false;
    if (!user) {
      const [createdUser] = await tx.insert(users).values({
        email: input.email,
        firstName: input.firstName || "Player",
        lastName: input.lastName || null,
        profileImageUrl: input.profileImageUrl || null,
        passwordHash: null,
        role: "player",
      }).onConflictDoNothing().returning();
      if (createdUser) {
        user = createdUser;
        isNewAccount = true;
        await tx.insert(playerSetupProfiles).values({
          userId: user.id,
          answers: {
            leadMagnetOnboardingDay: 1,
            sevenDaySignupStage: "profile",
          },
        });
      } else {
        [user] = await tx.select().from(users).where(sql`lower(${users.email}) = ${input.email}`).limit(1);
      }
    }
    if (!user) throw new Error("Could not find or create the PLAYR1 account");

    const [identityForProvider] = await tx.select().from(authProviderIdentities).where(and(
      eq(authProviderIdentities.userId, user.id),
      eq(authProviderIdentities.provider, input.provider),
    )).limit(1);
    if (identityForProvider) {
      if (identityForProvider.providerUserId === input.subject) return { user, isNewAccount: false };
      throw new Error("A different account from this provider is already linked to this PLAYR1 profile.");
    }

    const [createdIdentity] = await tx.insert(authProviderIdentities).values({
      userId: user.id,
      provider: input.provider,
      providerUserId: input.subject,
      email: input.email,
    }).onConflictDoNothing().returning();

    if (!createdIdentity) {
      const [racedIdentity] = await tx.select().from(authProviderIdentities).where(and(
        eq(authProviderIdentities.provider, input.provider),
        eq(authProviderIdentities.providerUserId, input.subject),
      )).limit(1);
      if (racedIdentity?.userId === user.id) return { user, isNewAccount: false };
      throw new Error("This provider account is already linked to a different PLAYR1 profile.");
    }

    return { user, isNewAccount };
  });
}

async function takeLoginState(rawState: unknown, provider: OAuthProvider): Promise<LoginState | null> {
  if (typeof rawState !== "string" || rawState.length < 20 || rawState.length > 200) return null;
  const stateHash = hashOAuthValue(rawState);
  const [state] = await db.delete(authOAuthLoginStates).where(and(
    eq(authOAuthLoginStates.stateHash, stateHash),
    eq(authOAuthLoginStates.provider, provider),
    gt(authOAuthLoginStates.expiresAt, new Date()),
  )).returning();
  return state ?? null;
}

async function finishProviderSignIn(
  provider: OAuthProvider,
  state: LoginState,
  identity: {
    subject: string;
    email: string | null;
    emailVerified: boolean;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  },
  res: Response,
  options: { nativeHtmlRedirect?: boolean } = {},
): Promise<void> {
  const { user, isNewAccount } = await createOrLinkUser({ provider, ...identity });
  const nextPath = getOAuthSignInNextPath(isNewAccount, state.returnTo);

  if (state.clientType === "native") {
    if (!state.nativeCodeChallenge) throw new Error("The native sign-in request is incomplete");
    const code = crypto.randomBytes(32).toString("base64url");
    await db.insert(authOAuthCallbackCodes).values({
      codeHash: hashOAuthValue(code),
      stateHash: state.stateHash,
      userId: user.id,
      nativeCodeChallenge: state.nativeCodeChallenge,
      returnTo: nextPath,
      isNewAccount,
      expiresAt: new Date(Date.now() + NATIVE_CODE_TTL_MS),
    });
    const callbackUrl = makeNativeCallbackUrl({ code, state: state.stateHash });
    if (options.nativeHtmlRedirect) {
      res.status(200).type("html").send(
        `<!doctype html><meta name="viewport" content="width=device-width"><script>window.location.replace(${JSON.stringify(callbackUrl)});</script>`,
      );
    } else {
      res.redirect(303, callbackUrl);
    }
    return;
  }

  setAuthSession(res, user.id);
  res.redirect(303, new URL(nextPath, authOrigin()).toString());
}

async function exchangeAppleCode(code: string, redirectUri: string): Promise<{ idToken: string }> {
  const clientId = process.env.APPLE_SERVICES_ID;
  if (!clientId) throw new Error("Apple sign-in is not configured");
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: createAppleClientSecret(),
    code,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  });
  const response = await fetch(`${APPLE_ISSUER}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Apple authorization code exchange failed");
  const tokens = await response.json() as { id_token?: string };
  if (!tokens.id_token) throw new Error("Apple did not return an identity token");
  return { idToken: tokens.id_token };
}

async function sendProviderFailure(
  state: LoginState,
  res: Response,
  options: { nativeHtmlRedirect?: boolean } = {},
): Promise<void> {
  if (state.clientType === "native") {
    const callbackUrl = makeNativeCallbackUrl({
      error: "provider",
      state: state.stateHash,
    });
    if (options.nativeHtmlRedirect) {
      res.status(200).type("html").send(
        `<!doctype html><meta name="viewport" content="width=device-width"><script>window.location.replace(${JSON.stringify(callbackUrl)});</script>`,
      );
    } else {
      res.redirect(303, callbackUrl);
    }
    return;
  }
  res.redirect(303, safeBrowserErrorRedirect(state.returnTo));
}

export function registerOAuthSignInRoutes(app: Express): void {
  app.get("/.well-known/apple-app-site-association", (_req, res) => {
    res
      .setHeader("Content-Type", "application/json")
      .setHeader("Cache-Control", "public, max-age=3600")
      .json({
        webcredentials: {
          apps: ["5FL9TJVJQX.com.playr1.training"],
        },
      });
  });

  app.get("/api/auth/oauth/providers", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      google: isProviderConfigured("google"),
      apple: isProviderConfigured("apple"),
    });
  });

  app.post("/api/auth/oauth/:provider/start", async (req, res) => {
    const provider = req.params.provider as OAuthProvider;
    if (provider !== "google" && provider !== "apple") {
      return res.status(404).json({ message: "Sign-in provider not found" });
    }
    if (!isProviderConfigured(provider)) {
      return res.status(503).json({
        message: provider === "apple"
          ? "Apple sign-in is not configured yet. Finish the Apple Developer setup first."
          : "Google sign-in is not configured yet.",
      });
    }

    const parsed = startSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid sign-in request" });
    if (parsed.data.client === "native" && !parsed.data.codeChallenge) {
      return res.status(400).json({ message: "A native PKCE challenge is required" });
    }

    try {
      const state = crypto.randomBytes(32).toString("base64url");
      const stateHash = hashOAuthValue(state);
      const nonce = crypto.randomBytes(32).toString("base64url");
      const redirectUri = getRedirectUri(provider);
      const providerVerifier = provider === "google" ? createPkceVerifier() : null;

      await db.delete(authOAuthLoginStates).where(lt(authOAuthLoginStates.expiresAt, new Date()));
      await db.delete(authOAuthCallbackCodes).where(lt(authOAuthCallbackCodes.expiresAt, new Date()));
      await db.insert(authOAuthLoginStates).values({
        stateHash,
        provider,
        clientType: parsed.data.client,
        nonce,
        providerCodeVerifier: providerVerifier,
        nativeCodeChallenge: parsed.data.client === "native" ? parsed.data.codeChallenge : null,
        redirectUri,
        returnTo: safeAuthReturnTo(parsed.data.returnTo),
        expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS),
      });

      let authorizationUrl: string;
      if (provider === "google") {
        const client = getGoogleClient(redirectUri);
        authorizationUrl = client.generateAuthUrl({
          access_type: "online",
          prompt: "select_account",
          scope: ["openid", "email", "profile"],
          state,
          nonce,
          code_challenge: providerVerifier ? createPkceChallenge(providerVerifier) : undefined,
          code_challenge_method: providerVerifier ? CodeChallengeMethod.S256 : undefined,
        });
      } else {
        const url = new URL(`${APPLE_ISSUER}/auth/authorize`);
        url.search = new URLSearchParams({
          client_id: process.env.APPLE_SERVICES_ID!,
          redirect_uri: redirectUri,
          response_type: "code",
          response_mode: "form_post",
          scope: "name email",
          state,
          nonce,
        }).toString();
        authorizationUrl = url.toString();
      }

      res.setHeader("Cache-Control", "no-store");
      res.json({ authorizationUrl, state: stateHash });
    } catch (error) {
      console.error(`${provider} sign-in start failed:`, error instanceof Error ? error.name : "unknown error");
      res.status(500).json({ message: "Could not start sign-in. Please try again." });
    }
  });

  app.get("/api/auth/google/sign-in/callback", async (req, res) => {
    const state = await takeLoginState(req.query.state, "google");
    if (!state) return res.status(400).send("This sign-in link has expired. Please start again.");
    if (req.query.error || typeof req.query.code !== "string") {
      return sendProviderFailure(state, res);
    }

    try {
      const client = getGoogleClient(state.redirectUri);
      const { tokens } = await client.getToken({
        code: req.query.code,
        codeVerifier: state.providerCodeVerifier ?? undefined,
        redirect_uri: state.redirectUri,
      });
      if (!tokens.id_token) throw new Error("Google did not return an identity token");
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const claims = ticket.getPayload();
      if (!claims?.sub || claims.nonce !== state.nonce) throw new Error("Google identity token did not match the sign-in request");
      await finishProviderSignIn("google", state, {
        subject: claims.sub,
        email: claims.email ? normalizeEmail(claims.email) : null,
        emailVerified: claims.email_verified === true,
        firstName: claims.given_name,
        lastName: claims.family_name,
        profileImageUrl: claims.picture,
      }, res);
    } catch (error) {
      console.error("Google sign-in callback failed:", error instanceof Error ? error.name : "unknown error");
      await sendProviderFailure(state, res);
    }
  });

  app.post("/api/auth/apple/callback", async (req, res) => {
    const state = await takeLoginState(req.body?.state, "apple");
    if (!state) return res.status(400).send("This sign-in link has expired. Please start again.");
    if (req.body?.error || typeof req.body?.code !== "string") {
      return sendProviderFailure(state, res, { nativeHtmlRedirect: true });
    }

    try {
      const { idToken } = await exchangeAppleCode(req.body.code, state.redirectUri);
      const identity = await verifyAppleIdentityToken(idToken, state.nonce);
      const name = getAppleDisplayName(req);
      await finishProviderSignIn("apple", state, {
        ...identity,
        ...name,
      }, res, { nativeHtmlRedirect: true });
    } catch (error) {
      console.error("Apple sign-in callback failed:", error instanceof Error ? error.name : "unknown error");
      await sendProviderFailure(state, res, { nativeHtmlRedirect: true });
    }
  });

  app.post("/api/auth/oauth/native/exchange", async (req, res) => {
    const parsed = nativeExchangeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid sign-in callback" });

    const expectedChallenge = createPkceChallenge(parsed.data.codeVerifier);
    const [callbackCode] = await db.delete(authOAuthCallbackCodes).where(and(
      eq(authOAuthCallbackCodes.codeHash, hashOAuthValue(parsed.data.code)),
      eq(authOAuthCallbackCodes.stateHash, parsed.data.state),
      eq(authOAuthCallbackCodes.nativeCodeChallenge, expectedChallenge),
      gt(authOAuthCallbackCodes.expiresAt, new Date()),
    )).returning();
    if (!callbackCode) return res.status(400).json({ message: "This sign-in callback expired or was already used." });

    const [user] = await db.select().from(users).where(eq(users.id, callbackCode.userId)).limit(1);
    if (!user) return res.status(401).json({ message: "The signed-in account is no longer available." });
    const token = setAuthSession(res, user.id);
    res.setHeader("Cache-Control", "no-store");
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      nextPath: callbackCode.returnTo,
      isNewAccount: callbackCode.isNewAccount,
    });
  });
}
