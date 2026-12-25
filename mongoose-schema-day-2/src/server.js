require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { disconnectDB } = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;
const HOST = "0.0.0.0";

let server;
let shuttingDown = false;

const gracefulShutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

    const forceTimer = setTimeout(() => {
        console.error("Forced shutdown after timeout.");
        process.exit(1);
    }, 10000);
    forceTimer.unref();

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((err) => (err ? reject(err) : resolve()));
            });
            console.log("HTTP server closed.");
        }
        await disconnectDB();
        process.exit(0);
    } catch (error) {
        console.error("Error during shutdown:", error.message);
        process.exit(1);
    }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Promise Rejection:", reason);
    gracefulShutdown("unhandledRejection");
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    gracefulShutdown("uncaughtException");
});

const startServer = async () => {
    await connectDB();

    server = app.listen(PORT, HOST, () => {
        const mode = process.env.NODE_ENV || "development";
        console.log(`UserHub API running on port ${PORT} (${mode})`);
    });
};

startServer();
