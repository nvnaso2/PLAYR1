import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import type { Express, Request, RequestHandler, Response } from "express";

declare global {
  namespace Express {
    interface Request {
      user?: { claims: { sub: string } };
    }
  }
}

// Express cannot express middleware-refined request types in route overloads.
// The authentication middleware still guarantees req.user at runtime; route
// handlers use the regular request shape so they remain valid Express handlers.
export type AuthenticatedRequest = Request<any, any, any, any> & { user: { claims: { sub: string } } };
import session from "express-session";
import connectPg from "connect-pg-simple";
import cookieParser from "cookie-parser";
import { db } from "./db";
import { users } from "@shared/models/auth";
import { playerSetupProfiles, userProfiles } from "@shared/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { sendPasswordResetEmail } from "./email";
import {
  AUTH_REQUIRED_CODE,
  AUTH_TOKEN_TTL_SECONDS,
  AUTH_TOKEN_TTL_MS,
  invalidAuthTokenResponse,
  shouldRefreshAuthToken,
} from "./auth-session-utils";

const JWT_SECRET: string = process.env.SESSION_SECRET ?? (() => {
  throw new Error("SESSION_SECRET environment variable is required");
})();
const SALT_ROUNDS = 12;
const TOKEN_EXPIRY = AUTH_TOKEN_TTL_SECONDS;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function setAuthSession(res: Response, userId: string): string {
  const token = generateToken(userId);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  return token;
}

export function verifyToken(token: string): { sub: string; iat?: number; exp?: number } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { sub: string; iat?: number; exp?: number };
  } catch {
    return null;
  }
}

const COOKIE_NAME = "playr1_token";
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: AUTH_TOKEN_TTL_MS,
  path: "/",
};

function authenticateToken(token: string, res: Response): { sub: string } | null {
  const payload = verifyToken(token);
  if (!payload?.sub) return null;

  if (shouldRefreshAuthToken(payload.iat)) {
    const refreshedToken = generateToken(payload.sub);
    res.cookie(COOKIE_NAME, refreshedToken, COOKIE_OPTIONS);
    res.setHeader("X-Auth-Token", refreshedToken);
  }
  return { sub: payload.sub };
}

function rejectInvalidToken(res: Response) {
  return res.status(401).json(invalidAuthTokenResponse());
}

function rejectMissingToken(res: Response) {
  return res.status(401).json({ code: AUTH_REQUIRED_CODE, message: "Unauthorized" });
}

// Like isAuthenticated, but never rejects: if a valid token is present we
// populate req.user; otherwise we just continue. Useful for endpoints that
// behave differently for guests vs signed-in users (e.g., personalising a
// public detail response with the caller's participant row).
export const optionalAuth: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    const payload = token ? authenticateToken(token, res) : null;
    if (payload) {
      (req as any).user = { claims: { sub: payload.sub } };
      return next();
    }
  }
  const token = (req as any).cookies?.[COOKIE_NAME];
  if (token) {
    const payload = authenticateToken(token, res);
    if (payload) {
      (req as any).user = { claims: { sub: payload.sub } };
    }
  }
  next();
};

export const isAuthenticated: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;
  let hasCredential = false;
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7);
    if (!bearerToken) return rejectMissingToken(res);
    hasCredential = true;
    const payload = authenticateToken(bearerToken, res);
    if (payload) {
      req.user = { claims: { sub: payload.sub } };
      return next();
    }
  }
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    hasCredential = true;
    const payload = authenticateToken(token, res);
    if (payload) {
      req.user = { claims: { sub: payload.sub } };
      return next();
    }
  }
  return hasCredential ? rejectInvalidToken(res) : rejectMissingToken(res);
};

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().optional(),
  startSevenDayOnboarding: z.boolean().optional(),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export function getAppBaseUrl(): string {
  if (process.env.REPLIT_DOMAINS) {
    return `https://${process.env.REPLIT_DOMAINS.split(",")[0].trim()}`;
  }
  return "http://localhost:5000";
}

function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function setupAuth(app: Express) {
  app.use(cookieParser());

  const sessionTtl = AUTH_TOKEN_TTL_MS;
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  app.use(
    session({
      secret: JWT_SECRET,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: sessionTtl,
      },
    })
  );
}

export function registerAuthRoutes(app: Express) {
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);

      const [existing] = await db.select().from(users).where(eq(users.email, data.email.toLowerCase()));
      if (existing) {
        return res.status(400).json({ message: "An account with this email already exists" });
      }

      const passwordHash = await hashPassword(data.password);
      const user = await db.transaction(async (tx) => {
        const [createdUser] = await tx
          .insert(users)
          .values({
            email: data.email.toLowerCase(),
            firstName: data.firstName,
            lastName: data.lastName || null,
            passwordHash,
          })
          .returning();
        if (data.startSevenDayOnboarding) {
          await tx.insert(playerSetupProfiles).values({
            userId: createdUser.id,
            answers: {
              leadMagnetOnboardingDay: 1,
              sevenDaySignupStage: "profile",
            },
          });
        }
        return createdUser;
      });

      const token = generateToken(user.id);
      res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
      res.status(201).json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        token,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Registration error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);

      const [user] = await db.select().from(users).where(eq(users.email, data.email.toLowerCase()));
      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const valid = await verifyPassword(data.password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = generateToken(user.id);
      res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        token,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie(COOKIE_NAME, { path: "/" });
    res.json({ success: true });
  });

  app.delete("/api/auth/me", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.claims.sub;
      await db.delete(users).where(eq(users.id, userId));
      res.clearCookie(COOKIE_NAME, { path: "/" });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  app.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const [profile] = await db.select({ profilePhotoUrl: userProfiles.profilePhotoUrl })
        .from(userProfiles).where(eq(userProfiles.userId, userId));
      const photoUrl = profile?.profilePhotoUrl || user.profileImageUrl;
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: photoUrl,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
      if (!user) {
        return res.json({ message: "If an account exists with that email, a reset link has been sent." });
      }

      const resetToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = hashResetToken(resetToken);
      const resetExpires = new Date(Date.now() + 60 * 60 * 1000);

      await db
        .update(users)
        .set({
          passwordResetToken: hashedToken,
          passwordResetExpires: resetExpires,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      const resetUrl = `${getAppBaseUrl()}/reset-password?token=${resetToken}`;
      const displayName = user.firstName || "there";

      if (user.email) {
        await sendPasswordResetEmail(user.email, displayName, resetUrl);
      }

      res.json({ message: "If an account exists with that email, a reset link has been sent." });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Failed to process request" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, password } = req.body;
      if (!token || !password) {
        return res.status(400).json({ message: "Token and new password are required" });
      }
      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }

      const [user] = await db.select().from(users).where(eq(users.passwordResetToken, hashResetToken(token)));
      if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      const passwordHash = await hashPassword(password);
      await db
        .update(users)
        .set({
          passwordHash,
          passwordResetToken: null,
          passwordResetExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      res.json({ message: "Password has been reset successfully. You can now log in." });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Failed to reset password" });
    }
  });

  // Parent account creation via invite link (public — no auth required)
  app.post("/api/parent/register", async (req, res) => {
    try {
      const { inviteCode, firstName, email, password } = req.body;
      if (!inviteCode || !firstName || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
      }
      if (password.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }

      const { careerProfiles, parentLinks } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      const { db } = await import("./db");
      const { storage } = await import("./storage");

      // Validate the invite code
      const [career] = await db.select().from(careerProfiles).where(eq(careerProfiles.parentInviteCode, inviteCode));
      if (!career) {
        return res.status(404).json({ message: "Invalid or expired invite link" });
      }

      // Check if this player already has a linked parent
      const existingLink = await storage.getParentForPlayer(career.userId);
      if (existingLink) {
        return res.status(400).json({ message: "This player already has a linked parent account" });
      }

      // Check if email is already registered
      const [existingUser] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
      if (existingUser) {
        return res.status(400).json({ message: "An account with this email already exists. Please log in and go to /parent to link your account." });
      }

      const passwordHash = await hashPassword(password);
      const userId = crypto.randomUUID();
      const [newUser] = await db.insert(users).values({
        id: userId,
        email: email.toLowerCase().trim(),
        firstName: firstName.trim(),
        passwordHash,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();

      // Auto-link parent to the player
      await storage.createParentLink(newUser.id, career.userId);

      // Issue auth token
      const token = generateToken(newUser.id);
      res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
      res.status(201).json({ id: newUser.id, email: newUser.email, firstName: newUser.firstName, token });
    } catch (error) {
      console.error("Parent register error:", error);
      res.status(500).json({ message: "Failed to create parent account" });
    }
  });
}
