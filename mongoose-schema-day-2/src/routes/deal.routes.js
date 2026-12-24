const express = require("express");
const {
    getDeals,
    createDeal,
    updateDeal,
    deleteDeal,
} = require("../controllers/deal.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", getDeals);
router.post("/", createDeal);
router.put("/:id", updateDeal);
router.patch("/:id", updateDeal);
router.delete("/:id", deleteDeal);

module.exports = router;
