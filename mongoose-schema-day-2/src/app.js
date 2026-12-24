const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Build allowed origins list for CORS with credentials
const defaultOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const envOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim()).filter(Boolean)
    : [];
const allowedOrigins = Array.from(new Set([...envOrigins, ...defaultOrigins]));

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (curl, Postman, Supertest, server-to-server)
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true,
    })
);

// Middleware: parse JSON request bodies and HTTP-only cookies
app.use(express.json());
app.use(cookieParser());

// Basic health-check route
app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Mongoose User Management API is running",
    });
});

// Authentication API routes
app.use("/api/auth", authRoutes);

// Protected User API routes
app.use("/api/users", userRoutes);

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