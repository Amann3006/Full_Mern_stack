const express = require("express");
const {
    getCompanies,
    getCompanyById,
    createCompany,
    updateCompany,
    deleteCompany,
} = require("../controllers/company.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/", getCompanies);
router.get("/:id", getCompanyById);
router.post("/", createCompany);
router.put("/:id", updateCompany);
router.patch("/:id", updateCompany);
router.delete("/:id", deleteCompany);

module.exports = router;
