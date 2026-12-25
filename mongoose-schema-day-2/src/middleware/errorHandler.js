const errorHandler = (err, req, res, next) => {
    // Log the real error on the server for debugging (never send it to the client)
    console.error(`[Error] ${err.name}:`, err.message);

    // 1. Mongoose Validation Error (missing fields, min/max, regex, or invalid types on create)
    if (err.name === "ValidationError") {
        const errors = {};

        for (const [field, detail] of Object.entries(err.errors)) {
            if (detail.name === "CastError") {
                // Turn ugly internal Mongoose cast messages into clear ones
                errors[field] = `${field} must be a valid ${detail.kind}`;
            } else {
                errors[field] = detail.message;
            }
        }

        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors,
        });
    }

    // 2. MongoDB Duplicate Key Error (e.g., unique email already exists)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || "field";

        return res.status(409).json({
            success: false,
            message: `Duplicate value: ${field} already exists`,
        });
    }

    // 3. Mongoose CastError (invalid ObjectId in URL or wrong data type on update)
    if (err.name === "CastError") {
        const message =
            err.path === "_id"
                ? "Invalid user ID format"
                : `Invalid value for ${err.path}: expected a valid ${err.kind}`;

        return res.status(400).json({
            success: false,
            message,
        });
    }

    // 4. CORS or explicit HTTP status errors (e.g., 403 Origin not allowed)
    if (err.status === 403 || err.message === "Origin not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed by CORS",
        });
    }

    // 5. Malformed JSON request body
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload in request body",
        });
    }

    // 5. JWT authentication errors
    if (err.name === "JsonWebTokenError") {
        return res.status(401).json({
            success: false,
            message: "Invalid authentication token",
        });
    }

    if (err.name === "TokenExpiredError") {
        return res.status(401).json({
            success: false,
            message: "Session expired. Please log in again.",
        });
    }

    // 6. Fallback for unexpected errors (never expose stack traces or DB internals)
    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
};

module.exports = errorHandler;