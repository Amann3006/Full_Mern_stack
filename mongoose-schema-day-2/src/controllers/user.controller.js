const User = require("../models/User");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// @desc    Create a new user
// @route   POST /api/users
const createUser = async (req, res, next) => {
    try {
        const { firstName, lastName, email, age, isActive, role } = req.body || {};

        const missingErrors = {};
        if (age === undefined || age === null || age === "") {
            missingErrors.age = "Age is required";
        }
        if (typeof lastName !== "string" || !lastName.trim()) {
            missingErrors.lastName = "Last name is required";
        }
        if (Object.keys(missingErrors).length > 0) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: missingErrors,
            });
        }

        const user = await User.create({
            firstName,
            lastName,
            email,
            age,
            isActive,
            ...(role === "user" || role === "admin" ? { role } : {}),
        });

        return res.status(201).json({
            success: true,
            message: "User created successfully",
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get dashboard statistics and recent users
// @route   GET /api/users/stats
const getDashboardStats = async (_req, res, next) => {
    try {
        const [totalUsers, activeUsers, adminUsers, recentUsers] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ isActive: true }),
            User.countDocuments({ role: "admin" }),
            User.find().sort({ createdAt: -1 }).limit(5),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                totalUsers,
                activeUsers,
                inactiveUsers: Math.max(0, totalUsers - activeUsers),
                adminUsers,
                recentUsers,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all users (supports optional ?search=, ?status=, and ?role= queries)
// @route   GET /api/users
const getAllUsers = async (req, res, next) => {
    try {
        const { search, status, role } = req.query || {};
        const filter = {};

        if (typeof search === "string" && search.trim()) {
            const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [
                { firstName: safeRegex },
                { lastName: safeRegex },
                { email: safeRegex },
            ];
        }

        if (status === "active") {
            filter.isActive = true;
        } else if (status === "inactive") {
            filter.isActive = false;
        }

        if (role === "user" || role === "admin") {
            filter.role = role;
        }

        const users = await User.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: users.length,
            data: users,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single user by ID
// @route   GET /api/users/:id
const getUserById = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a user by ID
// @route   PUT /api/users/:id
const updateUser = async (req, res, next) => {
    try {
        const allowedFields = ["firstName", "lastName", "email", "age", "isActive"];
        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const user = await User.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: "after",
            runValidators: true,
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "User updated successfully",
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a user by ID
// @route   DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "User deleted successfully",
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createUser,
    getDashboardStats,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
};