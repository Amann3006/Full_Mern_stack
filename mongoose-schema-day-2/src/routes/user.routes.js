const express = require("express");
const {
    createUser,
    getDashboardStats,
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
} = require("../controllers/user.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();

// Protect all /api/users routes with JWT authentication middleware
router.use(protect);

// GET /api/users/stats (must be registered BEFORE /:id)
router.get("/stats", getDashboardStats);

// POST /api/users
router.post("/", createUser);

// GET /api/users
router.get("/", getAllUsers);

// GET /api/users/:id
router.get("/:id", getUserById);

// PUT /api/users/:id
router.put("/:id", updateUser);

// PATCH /api/users/:id
router.patch("/:id", updateUser);

// DELETE /api/users/:id
router.delete("/:id", deleteUser);

module.exports = router;