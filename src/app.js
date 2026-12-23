const express = require("express");
const userRoutes = require("./routes/user.routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Middleware: lets Express read JSON data sent in request bodies
app.use(express.json());

// Basic health-check route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Mongoose User Management API is running",
    });
});

// User API routes
app.use("/api/users", userRoutes);

// Centralized error handler (MUST be registered after all routes)
app.use(errorHandler);

module.exports = app;