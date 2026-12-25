const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const compression = require("compression");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const crmRoutes = require("./routes/crm.routes");
const companyRoutes = require("./routes/company.routes");
const customerRoutes = require("./routes/customer.routes");
const dealRoutes = require("./routes/deal.routes");
const activityRoutes = require("./routes/activity.routes");
const errorHandler = require("./middleware/errorHandler");
const { getDatabaseStatus } = require("./config/db");

const app = express();

// Trust reverse proxy headers (Render, Railway, Fly.io, Cloudflare) for Secure cookies & IP
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Secure HTTP headers
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    })
);

// Gzip/deflate response compression
app.use(compression());

// Build allowed CORS origins from FRONTEND_URL / CLIENT_URL
const buildAllowedOrigins = () => {
    const isProduction = process.env.NODE_ENV === "production";
    const rawEnv = [process.env.FRONTEND_URL, process.env.CLIENT_URL]
        .filter(Boolean)
        .join(",");
    const envOrigins = rawEnv
        .split(",")
        .map((origin) => origin.trim().replace(/\/+$/, ""))
        .filter(Boolean);

    const devDefaults = isProduction
        ? []
        : ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"];

    return Array.from(new Set([...envOrigins, ...devDefaults]));
};

app.use(
    cors({
        origin: (origin, callback) => {
            const allowedOrigins = buildAllowedOrigins();
            // Allow non-browser clients (curl, health checks, Supertest, server-to-server)
            if (!origin) {
                return callback(null, true);
            }
            const normalized = origin.replace(/\/+$/, "");
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true);
            }
            const err = new Error("Origin not allowed by CORS");
            err.status = 403;
            return callback(err);
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "Accept"],
    })
);

// Parse JSON bodies (with safe size limit) and HTTP-only cookies
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Basic root endpoint
app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "UserHub CRM API is running",
        health: "/api/health",
    });
});

// Production health-check endpoint
app.get("/api/health", (_req, res) => {
    const db = getDatabaseStatus();
    const isHealthy = db.readyState === 1 || process.env.NODE_ENV === "test";
    return res.status(isHealthy ? 200 : 503).json({
        success: isHealthy,
        status: isHealthy ? "ok" : "degraded",
        environment: process.env.NODE_ENV || "development",
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        database: db,
    });
});

// Authentication API routes
app.use("/api/auth", authRoutes);

// Protected User API routes
app.use("/api/users", userRoutes);

// Protected CRM API routes
app.use("/api/crm", crmRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/deals", dealRoutes);
app.use("/api/activities", activityRoutes);

// 404 handler for unknown API routes
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

// Centralized error handler (MUST be registered after all routes)
app.use(errorHandler);

module.exports = app;
module.exports.buildAllowedOrigins = buildAllowedOrigins;
