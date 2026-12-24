const express = require("express");
const {
    signup,
    login,
    logout,
    getMe,
} = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();

// POST /api/auth/signup
router.post("/signup", signup);

// POST /api/auth/login
router.post("/login", login);

// POST /api/auth/logout
router.post("/logout", logout);

// GET /api/auth/me (Protected)
router.get("/me", protect, getMe);

module.exports = router;
