// Keep this import first — Sentry must load before all other modules
import "./instrument";
import { Sentry } from "./instrument";

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import jwt from "jsonwebtoken";
import { registerModularRoutes } from "./routes/index";

import { ensureIpnRegistered } from "./services/pesapal.js";
import { 
initWebSocketServer, closeWebSocketServer } from "./ws";
import { startRentScheduler } from "./services/rentScheduler";
import { startMpesaSweep }   from "./services/mpesaSweep";
import { startLeaseScheduler } from "./services/leaseScheduler";
import { startReportScheduler } from "./services/reportScheduler";
import { startDigestScheduler } from "./services/digestScheduler";
import { runRegulatoryCertsMigration } from "./services/regulatory-certs-migration";
import { createServer } from "http";
import { log, serveStatic } from "./vite";
import { logger } from "./lib/logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

// Validate required env vars at startup
const REQUIRED_ENV = ["DATABASE_URL", "JWT_SECRET", "JWT_REFRESH_SECRET"];
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    logger.error(`FATAL: Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = (
  process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // native apps / curl
      if (
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV === "development"
      ) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.options("*", cors());

// ── Body parsers ──────────────────────────────────────────────────────────────
// Hardware webhooks (cameras / readers) sign the exact bytes they send; keep those bytes for the HMAC check, because
// re-serialising the parsed JSON rarely reproduces them (spacing, key order, number formatting).
app.use(express.json({
  limit: "10mb",
  verify: (req: any, _res, buf) => {
    if (req.originalUrl?.startsWith("/api/security/hardware-event")) req.rawBody = buf;
  },
}));
app.use(express.urlencoded({ extended: false, limit: "10mb" }));
app.use(cookieParser());

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Offices, estates and gate posts often share ONE public IP (NAT / mobile
// data), so limits keyed purely on IP lock out a whole team together. Rules:
//   - login: only FAILED attempts count (brute force is still capped at 20 per
//     15 min per IP) — a team signing in at 8am never trips it.
//   - signup / forgot-password: 20 per 15 min per IP.
//   - token refresh: generous, it runs silently for every signed-in user.
//   - general API: per signed-in USER (verified token), not per IP; requests
//     with no valid token share a smaller per-IP bucket.
const tooMany = { message: "Too many requests, please try again later." };

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  message: tooMany,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: tooMany,
  standardHeaders: true,
  legacyHeaders: false,
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: tooMany,
  standardHeaders: true,
  legacyHeaders: false,
});

function apiLimitKey(req: Request): string {
  const header = req.headers.authorization;
  const secret = process.env.JWT_SECRET;
  if (header?.startsWith("Bearer ") && secret) {
    try {
      const decoded: any = jwt.verify(header.slice(7), secret);
      const id = decoded?.userId ?? decoded?.id ?? decoded?.sub;
      if (id) return `u:${id}`;
    } catch { /* invalid or expired: fall through to the IP bucket */ }
  }
  return `ip:${ipKeyGenerator(req.ip ?? "")}`;
}

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  // 300/min per signed-in user; 120/min per IP for anonymous traffic.
  max: (req) => (apiLimitKey(req as Request).startsWith("u:") ? 300 : 120),
  keyGenerator: (req) => apiLimitKey(req as Request),
  message: tooMany,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === "development",
});

app.use("/api/auth/login", loginLimiter);
app.use("/api/auth/signup", authLimiter);
app.use("/api/auth/forgot-password", authLimiter);
app.use("/api/auth/refresh", refreshLimiter);
app.use("/api", apiLimiter);

// ── Request logging ───────────────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  const reqPath = req.path;
  let capturedJson: Record<string, any> | undefined;

  const origJson = res.json.bind(res);
  res.json = function (body: any) {
    capturedJson = body;
    return origJson(body);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (reqPath.startsWith("/api")) {
      let line = `${req.method} ${reqPath} ${res.statusCode} in ${duration}ms`;
      if (capturedJson && res.statusCode >= 400) {
        line += ` :: ${JSON.stringify(capturedJson)}`;
      }
      if (line.length > 120) line = line.slice(0, 119) + "…";
      log(line);
    }
  });

  next();
});

// ── Static uploads (dev fallback only) ────────────────────────────────────────
// In production, files are stored in S3/R2 and served directly from the bucket
// URL returned by resolveUploadUrl().  This route only handles the local-disk
// fallback that s3Upload uses when S3_* env vars are absent (i.e. local dev).
// It is harmless in production but serves nothing — all URLs will point to S3.
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ── Routes ────────────────────────────────────────────────────────────────────
(async () => {
  try {
    registerModularRoutes(app);

  // Sentry error handler — must be registered after all routes
  Sentry.setupExpressErrorHandler(app);

    // ── Pesapal IPN registration ──────────────────────────────────────────────
    // Register our webhook URL with Pesapal once at startup so IPN callbacks
    // are delivered to /api/billing/webhook.  Only runs when credentials are set.
    if (process.env.PESAPAL_CONSUMER_KEY && process.env.PESAPAL_IPN_URL) {
      ensureIpnRegistered()
        .then((ipnId) => log(`Pesapal IPN registered: ${ipnId}`))
        .catch((err) => log(`Pesapal IPN registration skipped: ${err.message}`));
    }

    // ── Global error handler ──────────────────────────────────────────────────
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      if (status >= 500) log(`Error: ${message}${err.cause?.message ? ` — cause: ${err.cause.message}` : ""}`);
      res.status(status).json({ message });
    });

    // ── Static frontend (production only) ─────────────────────────────────────
    if (app.get("env") !== "development") {
      serveStatic(app);
    } else {
      log("Development mode: frontend served by Vite on port 5173");
    }

    const port = parseInt(process.env.PORT || "5000", 10);
    const httpServer = createServer(app);

    // Initialise WebSocket server on the same HTTP server (path /ws)
    initWebSocketServer(httpServer);

    // ── Bind to the port immediately ──────────────────────────────────────────
    // Platforms like Render start scanning for an open port right after the
    // container starts, and fail the deploy if none is found in time. Everything
    // below this point is background startup work — it can take as long as it
    // needs without ever blocking that readiness check.
    httpServer.listen(port, "0.0.0.0", () => {
      log(`Server running on port ${port} [${app.get("env")}]`);
    });

    // ── Pending table migrations ───────────────────────────────────────────────
    await runRegulatoryCertsMigration();

    // ── Rent scheduler ────────────────────────────────────────────────────────
    startRentScheduler();

    // ── M-Pesa pending transaction sweep (every 5 min) ───────────────────────
    startMpesaSweep();

    // ── Lease lifecycle scheduler (expiry notices, auto-expire) ───────────────
    startLeaseScheduler();

    // ── Monthly owner statement email scheduler ────────────────────────────────
    startReportScheduler();

    // ── In-app summary digest for admins/managers (07:00 EAT) ──────────────────
    startDigestScheduler();

    // Graceful shutdown
    process.on("SIGTERM", () => {
      log("SIGTERM received — shutting down gracefully");
      closeWebSocketServer();
      httpServer.close(() => process.exit(0));
    });
  } catch (err) {
    logger.error("Failed to start server:", err);
    process.exit(1);
  }
})();