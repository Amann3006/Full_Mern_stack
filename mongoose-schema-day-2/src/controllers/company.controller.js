const Company = require("../models/Company");
const Customer = require("../models/Customer");
const {
    escapeRegex,
    isValidObjectId,
    parsePagination,
    parseSort,
    buildPaginationMeta,
} = require("../utils/queryHelper");

// @desc    Get companies with optional search, industry filter, sorting, and pagination
// @route   GET /api/companies
const getCompanies = async (req, res, next) => {
    try {
        const { search, industry } = req.query || {};
        const filter = {};

        if (typeof search === "string" && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [{ name: regex }, { industry: regex }, { address: regex }];
        }
        if (typeof industry === "string" && industry.trim() && industry !== "all") {
            filter.industry = new RegExp(`^${escapeRegex(industry.trim())}$`, "i");
        }

        const { page, limit, skip } = parsePagination(req.query, 10);
        const sort = parseSort(req.query, ["name", "industry", "createdAt"], "createdAt");

        const [companies, totalRecords] = await Promise.all([
            Company.find(filter)
                .populate("customers", "fullName email status customerId")
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Company.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: companies,
            pagination: buildPaginationMeta(page, limit, totalRecords),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single company with associated customers
// @route   GET /api/companies/:id
const getCompanyById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid company ID format",
            });
        }

        const company = await Company.findById(req.params.id).populate(
            "customers",
            "fullName email phone status customerId createdAt"
        );

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: company,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new company
// @route   POST /api/companies
const createCompany = async (req, res, next) => {
    try {
        const { name, industry, website, address } = req.body || {};

        const company = await Company.create({
            name,
            industry,
            website,
            address,
        });

        return res.status(201).json({
            success: true,
            message: "Company created successfully",
            data: company,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a company
// @route   PUT /api/companies/:id
// @route   PATCH /api/companies/:id
const updateCompany = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid company ID format",
            });
        }

        const allowedFields = ["name", "industry", "website", "address"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body?.[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        const company = await Company.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: "after",
            runValidators: true,
        }).populate("customers", "fullName email status customerId");

        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Company updated successfully",
            data: company,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a company and clear company references from customers
// @route   DELETE /api/companies/:id
const deleteCompany = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid company ID format",
            });
        }

        const company = await Company.findByIdAndDelete(req.params.id);
        if (!company) {
            return res.status(404).json({
                success: false,
                message: "Company not found",
            });
        }

        // Prevent dangling ObjectId references on associated customers
        await Customer.updateMany(
            { company: company._id },
            { $set: { company: null } }
        );

        return res.status(200).json({
            success: true,
            message: "Company deleted successfully",
            data: company,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCompanies,
    getCompanyById,
    createCompany,
    updateCompany,
    deleteCompany,
};
