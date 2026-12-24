const User = require("../models/User");
const {
    COOKIE_NAME,
    signToken,
    getCookieOptions,
    getClearCookieOptions,
} = require("../utils/token");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sanitizeUser = (user) => {
    const obj = typeof user.toJSON === "function" ? user.toJSON() : { ...user };
    delete obj.password;
    delete obj.__v;
    return obj;
};

const splitName = (fullName) => {
    const parts = String(fullName).trim().split(/\s+/);
    const firstName = parts[0] || "";
    const lastName = parts.slice(1).join(" ");
    return { firstName, lastName };
};

// @desc    Register a new user account
// @route   POST /api/auth/signup
const signup = async (req, res, next) => {
    try {
        const { name, firstName, lastName, email, password, confirmPassword, age } =
            req.body || {};

        const errors = {};

        const resolvedFullName =
            typeof name === "string" && name.trim()
                ? name.trim()
                : [firstName, lastName].filter(Boolean).join(" ").trim();

        if (!resolvedFullName) {
            errors.name = "Name is required";
        } else if (resolvedFullName.length < 2) {
            errors.name = "Name must be at least 2 characters long";
        }

        const normalizedEmail =
            typeof email === "string" ? email.trim().toLowerCase() : "";
        if (!normalizedEmail) {
            errors.email = "Email is required";
        } else if (!EMAIL_REGEX.test(normalizedEmail)) {
            errors.email = "Please provide a valid email address";
        }

        if (typeof password !== "string" || password.length === 0) {
            errors.password = "Password is required";
        } else if (password.length < 6) {
            errors.password = "Password must be at least 6 characters long";
        }

        if (typeof confirmPassword !== "string" || confirmPassword.length === 0) {
            errors.confirmPassword = "Confirm password is required";
        } else if (password !== confirmPassword) {
            errors.confirmPassword = "Passwords do not match";
        }

        if (age !== undefined && age !== null && age !== "") {
            const parsedAge = Number(age);
            if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 100) {
                errors.age = "Age must be a number between 18 and 100";
            }
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors,
            });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
                errors: {
                    email: "An account with this email already exists",
                },
            });
        }

        const parsedName = splitName(resolvedFullName);
        const userData = {
            firstName: parsedName.firstName,
            lastName: parsedName.lastName,
            email: normalizedEmail,
            password,
        };

        if (age !== undefined && age !== null && age !== "") {
            userData.age = Number(age);
        }

        const user = await User.create(userData);
        const token = signToken(user._id.toString());

        res.cookie(COOKIE_NAME, token, getCookieOptions());

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: sanitizeUser(user),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Authenticate user and set HTTP-only JWT cookie
// @route   POST /api/auth/login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};
        const errors = {};

        const normalizedEmail =
            typeof email === "string" ? email.trim().toLowerCase() : "";
        if (!normalizedEmail) {
            errors.email = "Email is required";
        } else if (!EMAIL_REGEX.test(normalizedEmail)) {
            errors.email = "Please provide a valid email address";
        }

        if (typeof password !== "string" || password.length === 0) {
            errors.password = "Password is required";
        }

        if (Object.keys(errors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors,
            });
        }

        const user = await User.findOne({ email: normalizedEmail }).select(
            "+password"
        );

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated. Contact an administrator.",
            });
        }

        const token = signToken(user._id.toString());
        res.cookie(COOKIE_NAME, token, getCookieOptions());

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: sanitizeUser(user),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Clear authentication cookie and log user out
// @route   POST /api/auth/logout
const logout = async (_req, res) => {
    res.clearCookie(COOKIE_NAME, getClearCookieOptions());

    return res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
};

// @desc    Get currently authenticated user profile
// @route   GET /api/auth/me
const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: sanitizeUser(req.user),
    });
};

module.exports = {
    signup,
    login,
    logout,
    getMe,
};
