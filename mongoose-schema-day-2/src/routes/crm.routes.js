const express = require("express");
const { getCrmStats } = require("../controllers/crmStats.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/stats", getCrmStats);

module.exports = router;
