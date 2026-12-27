import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import rateLimit from "express-rate-limit";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { seedDatabase } from "./seed";
import { runMigrations } from "stripe-replit-sync";
import { getStripeSync } from "./stripeClient";
import { runApplicationMigrations } from "./appMigrations";
import { ensureProCatalog } from "./proCatalog";
import { runNotificationJobs } from "./notification-jobs";
import { ensureRevenueCatWebhook } from "./revenuecat";

const app = express();
const httpServer = createServer(app);

app.set("trust proxy", 1);

app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers["x-no-compression"]) return false;
      if (req.headers.accept?.includes("text/event-stream")) return false;
      return compression.filter(req, res);
    },
  }),
);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (
    origin.startsWith("capacitor://")
    || origin.startsWith("ionic://")
    || origin === "http://localhost"
    || origin === "https://localhost"
  )) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Expose-Headers", "X-Auth-Token");
    if (req.method === "OPTIONS") return res.status(204).end();
  }
  next();
});

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// This must run before express.json() so Stripe can verify the signed bytes.
app.use("/api/stripe/webhook", express.raw({ type: "application/json" }));

app.use(
  express.json({
    limit: "20mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: "Too many attempts, please try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);
app.use("/api/auth/oauth", authLimiter);
app.use("/api/auth/google/sign-in/callback", authLimiter);
app.use("/api/auth/apple/callback", authLimiter);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { message: "Too many requests, please slow down" },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", apiLimiter);

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      if (duration > 300) {
        const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : path;
        log(`SLOW API RESPONSE ${req.method} ${route} ${res.statusCode} ${duration}ms (threshold: 300ms)`, "performance");
      }
      log(`${req.method} ${path} ${res.statusCode} in ${duration}ms`);
    }
  });

  next();
});

(async () => {
  await runApplicationMigrations();
  log("Application migrations complete");
  try {
    if (process.env.DATABASE_URL && process.env.REPLIT_DOMAINS) {
      await runMigrations({ databaseUrl: process.env.DATABASE_URL });
      const stripeSync = await getStripeSync();
      const webhookBaseUrl = `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`;
      await stripeSync.findOrCreateManagedWebhook(`${webhookBaseUrl}/api/stripe/webhook`);
      await ensureProCatalog();
      await stripeSync.syncBackfill();
      log("Stripe sync initialized");
    }
  } catch (error) {
    console.error("Stripe initialization skipped:", error);
  }
  await registerRoutes(httpServer, app);
  if (process.env.REVENUECAT_PROJECT_ID && process.env.REVENUECAT_APP_ID) {
    try {
      const webhook = await ensureRevenueCatWebhook();
      log(`RevenueCat ${webhook.environment} webhook ${webhook.created ? "created" : "updated"}`);
    } catch (error) {
      console.error("RevenueCat webhook setup failed:", error);
    }
  }
  
  // Seed the database with initial data
  try {
    await seedDatabase();
  } catch (error) {
    console.error("Failed to seed database:", error);
  }

  // Scheduled push digests/reminders are deduplicated in the database, so
  // multiple app instances or restarts do not duplicate user notifications.
  const notificationJobInterval = setInterval(() => {
    runNotificationJobs().catch((error) => console.error("Notification job failed:", error));
  }, 60 * 60 * 1000);
  notificationJobInterval.unref?.();

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const isProduction = process.env.NODE_ENV === "production";
    const message = isProduction && status >= 500
      ? "Internal Server Error"
      : err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
