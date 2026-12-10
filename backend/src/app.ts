import "dotenv/config";

import express from "express";
import path from "node:path";
import type { ErrorRequestHandler, Request } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import signupRoutes from "./modules/signup/signup.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import profilePhotoRoutes from "./modules/profile/profile-photo.routes.js";
import activityRoutes from "./modules/activities/activity.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import connectionsRouter from "./modules/connections/connections.routes.js";
import notificationsRouter from "./modules/notifications/notifications.routes.js";
import safetyRouter from "./modules/safety/safety.routes.js";
import chatRouter from "./modules/chat/chat.routes.js";

const app = express();

// Configure the allowed frontend origins.
// In production, set FRONTEND_ORIGINS to your real frontend origin(s),
// separated by commas.
const defaultOrigins = "http://localhost:3000,http://127.0.0.1:3000";

const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGINS || defaultOrigins)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

// Configure trust proxy when behind a reverse proxy (e.g. Render) or explicitly enabled.
if (process.env.TRUST_PROXY === "1" || process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Remove Express's X-Powered-By header.
app.disable("x-powered-by");

// Security headers.
// Cross-origin resource policy is set to cross-origin so the
// frontend can continue loading profile images served by the API.
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// CORS controls which browser origins may read API responses.
// It is not a replacement for authentication or CSRF protection.
app.use(
  cors({
    origin(origin, callback) {
      // Requests without Origin include tools such as PowerShell
      // and server-to-server requests; authorization still applies.
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new Error("CORS origin rejected"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "X-Requested-With"],
    maxAge: 600,
  }),
);

// A common JSON response for every rate limiter.
function createRateLimiter(
  windowMs: number,
  limit: number,
  message: string,
  options?: {
    skip?: (req: Request) => boolean;
    skipSuccessfulRequests?: boolean;
  },
) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,

    handler: (_req, res) => {
      res.status(429).json({ message });
    },

    ...(options?.skip ? { skip: options.skip } : {}),
    ...(options?.skipSuccessfulRequests
      ? { skipSuccessfulRequests: true }
      : {}),
  });
}

// General API protection.
// This is a starting point for development, not a DDoS solution.
const apiLimiter = createRateLimiter(
  15 * 60 * 1000,
  1000,
  "Too many API requests. Please try again later.",
);

// Signup creation: maximum 5 attempts per IP every 15 minutes.
const signupLimiter = createRateLimiter(
  15 * 60 * 1000,
  5,
  "Too many signup attempts. Please try again in 15 minutes.",
);

// OTP verification: maximum 10 requests per IP every 15 minutes.
// The existing per-user OTP attempt limit remains important too.
const otpLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many OTP verification attempts. Please try again later.",
  { skipSuccessfulRequests: true },
);

// Login: count failed attempts rather than successful responses.
const loginLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  "Too many login attempts. Please try again later.",
  { skipSuccessfulRequests: true },
);

// Chat sends: maximum 30 POST requests per IP per minute.
// GET requests used by chat polling do not consume this specific limit.
const chatWriteLimiter = createRateLimiter(
  60 * 1000,
  30,
  "You're sending messages too quickly. Please wait a moment.",
  { skip: (req) => req.method !== "POST" },
);

// Reports: maximum 10 submissions per IP per hour.
const reportLimiter = createRateLimiter(
  60 * 60 * 1000,
  10,
  "Too many reports submitted. Please try again later.",
);

// Apply limits before parsing request bodies and running routes.
app.use("/api", apiLimiter);

app.use("/api/auth/login", loginLimiter);

app.use("/api/signup/verify-otp", otpLimiter);
app.use("/api/signup/resend-otp", otpLimiter);

// Limit POST /api/signup without also counting OTP requests
// against the signup-creation limit.
app.use("/api/signup", (req, res, next) => {
  const pathname = req.originalUrl.split("?")[0];

  if (req.method === "POST" && pathname === "/api/signup") {
    return signupLimiter(req, res, next);
  }

  return next();
});

app.use("/api/chat", chatWriteLimiter);
app.use("/api/safety/reports", reportLimiter);

// Limit incoming body sizes.
// Multipart profile uploads are handled by their existing Multer routes.
app.use(express.json({ limit: "1mb", strict: true }));
app.use(
  express.urlencoded({
    extended: false,
    limit: "50kb",
  }),
);

// Health check endpoint for hosting providers (Render, etc.).
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

// Serve uploaded profile photos (local dev fallback).
app.use("/uploads", express.static(path.resolve("uploads")));

// Existing API routes — retained, not duplicated.
app.use("/api/signup", signupRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/profile", profilePhotoRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/connections", connectionsRouter);
app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationsRouter);
app.use("/api/safety", safetyRouter);
app.use("/api/chat", chatRouter);

// Consistent JSON for unknown API endpoints.
app.use("/api", (_req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});

// Central error handler. Do not return stack traces, SQL messages,
// or internal exception details to the browser.
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const details = error as {
    name?: unknown;
    message?: unknown;
    status?: unknown;
    type?: unknown;
    code?: unknown;
  };

  const errorMessage =
    typeof details.message === "string" ? details.message : "";

  if (errorMessage === "CORS origin rejected") {
    return res.status(403).json({
      message: "This browser origin is not allowed.",
    });
  }

  if (details.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  if (details.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large.",
    });
  }

  if (details.name === "MulterError") {
    const isTooLarge = details.code === "LIMIT_FILE_SIZE";

    return res.status(isTooLarge ? 413 : 400).json({
      message: isTooLarge
        ? "Uploaded file is too large."
        : "Invalid file upload.",
    });
  }

  const status =
    typeof details.status === "number" &&
    details.status >= 400 &&
    details.status < 500
      ? details.status
      : 500;

  if (status >= 500) {
    console.error("Unhandled Express error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }

  return res.status(status).json({
    message: "Invalid request.",
  });
};

app.use(errorHandler);

export default app;
