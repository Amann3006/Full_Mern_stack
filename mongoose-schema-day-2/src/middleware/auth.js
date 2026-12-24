const { COOKIE_NAME, verifyToken } = require("../utils/token");
const User = require("../models/User");

/**
 * Reusable Express middleware to protect private API routes.
 * 1. Reads JWT from the HTTP-only cookie first.
 * 2. Falls back to the Authorization: Bearer <token> header.
 * 3. Verifies the token signature and expiration using JWT_SECRET.
 * 4. Attaches req.userId (and req.user without password) to the request.
 */
const protect = async (req, res, next) => {
    try {
        let token = null;

        if (req.cookies && req.cookies[COOKIE_NAME]) {
            token = req.cookies[COOKIE_NAME];
        } else if (
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ) {
            token = req.headers.authorization.slice(7).trim();
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please log in.",
            });
        }

        let decoded;
        try {
            decoded = verifyToken(token);
        } catch (err) {
            if (err.name === "TokenExpiredError") {
                return res.status(401).json({
                    success: false,
                    message: "Session expired. Please log in again.",
                });
            }
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token.",
            });
        }

        if (!decoded || !decoded.id) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token.",
            });
        }

        const user = await User.findById(decoded.id).select("-password");
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "The user associated with this token no longer exists.",
            });
        }

        req.userId = user._id.toString();
        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = { protect };
