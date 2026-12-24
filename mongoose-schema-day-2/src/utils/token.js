const jwt = require("jsonwebtoken");

const COOKIE_NAME = "token";

const getJwtSecret = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET environment variable is not configured");
    }
    return process.env.JWT_SECRET;
};

/**
 * Parse a duration string (e.g. "1d", "12h", "30m", "60s") into milliseconds.
 * Falls back to 24 hours if format is unrecognized.
 */
const parseDurationToMs = (duration) => {
    if (!duration) return 24 * 60 * 60 * 1000;
    const match = String(duration).trim().match(/^(\d+)([smhd])$/i);
    if (!match) return 24 * 60 * 60 * 1000;

    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };

    return value * multipliers[unit];
};

const signToken = (userId) => {
    const expiresIn = process.env.JWT_EXPIRES_IN || "1d";
    return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn });
};

const verifyToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};

const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    const expiresIn = process.env.JWT_EXPIRES_IN || "1d";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: parseDurationToMs(expiresIn),
        path: "/",
    };
};

const getClearCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
    };
};

module.exports = {
    COOKIE_NAME,
    signToken,
    verifyToken,
    getCookieOptions,
    getClearCookieOptions,
};
