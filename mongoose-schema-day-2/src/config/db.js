const mongoose = require("mongoose");

const getMongoUri = () => process.env.MONGODB_URI || process.env.MONGO_URI;

const connectDB = async () => {
    const uri = getMongoUri();
    if (!uri) {
        throw new Error(
            "Database connection string missing. Set MONGODB_URI (or MONGO_URI) in environment variables."
        );
    }

    try {
        const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 10000,
        });
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

const disconnectDB = async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
        console.log("MongoDB connection closed cleanly.");
    }
};

const getDatabaseStatus = () => {
    const states = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    };
    const readyState = mongoose.connection.readyState;
    return {
        readyState,
        status: states[readyState] || "unknown",
    };
};

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.getDatabaseStatus = getDatabaseStatus;
