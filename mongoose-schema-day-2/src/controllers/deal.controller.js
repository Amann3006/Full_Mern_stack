const Deal = require("../models/Deal");
const { DEAL_STATUSES } = require("../models/Deal");
const Customer = require("../models/Customer");
const {
    escapeRegex,
    isValidObjectId,
    parsePagination,
    parseSort,
    buildPaginationMeta,
} = require("../utils/queryHelper");

const validateCustomerRef = async (customerId) => {
    if (!customerId) {
        return {
            ok: false,
            status: 400,
            message: "Associated customer is required",
            errors: { customer: "Please select a customer" },
        };
    }
    if (!isValidObjectId(customerId)) {
        return {
            ok: false,
            status: 400,
            message: "Invalid customer ID format",
            errors: { customer: "Invalid customer ID" },
        };
    }
    const exists = await Customer.findById(customerId).select("_id");
    if (!exists) {
        return {
            ok: false,
            status: 400,
            message: "Referenced customer does not exist",
            errors: { customer: "Selected customer does not exist" },
        };
    }
    return { ok: true, value: customerId };
};

// @desc    Get deals with search, status/customer filters, sorting, and pagination
// @route   GET /api/deals
const getDeals = async (req, res, next) => {
    try {
        const { search, status, customer } = req.query || {};
        const filter = {};

        if (typeof search === "string" && search.trim()) {
            filter.title = new RegExp(escapeRegex(search.trim()), "i");
        }

        if (typeof status === "string" && status.trim() && status !== "all") {
            if (!DEAL_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid deal status. Allowed: ${DEAL_STATUSES.join(", ")}`,
                });
            }
            filter.status = status;
        }

        if (typeof customer === "string" && customer.trim() && customer !== "all") {
            if (!isValidObjectId(customer)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid customer ID format",
                });
            }
            filter.customer = customer;
        }

        const { page, limit, skip } = parsePagination(req.query, 10);
        const sort = parseSort(
            req.query,
            ["title", "value", "status", "expectedCloseDate", "createdAt"],
            "createdAt"
        );

        const [deals, totalRecords] = await Promise.all([
            Deal.find(filter)
                .populate("customer", "fullName email customerId status")
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Deal.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: deals,
            pagination: buildPaginationMeta(page, limit, totalRecords),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new deal
// @route   POST /api/deals
const createDeal = async (req, res, next) => {
    try {
        const { title, value, customer, status, expectedCloseDate } = req.body || {};

        const customerCheck = await validateCustomerRef(customer);
        if (!customerCheck.ok) {
            return res.status(customerCheck.status).json({
                success: false,
                message: customerCheck.message,
                errors: customerCheck.errors,
            });
        }

        const deal = await Deal.create({
            title,
            value,
            customer: customerCheck.value,
            status,
            expectedCloseDate,
        });

        await deal.populate("customer", "fullName email customerId status");

        return res.status(201).json({
            success: true,
            message: "Deal created successfully",
            data: deal,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a deal (supports status-only PATCH updates)
// @route   PUT /api/deals/:id
// @route   PATCH /api/deals/:id
const updateDeal = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid deal ID format",
            });
        }

        const allowedFields = ["title", "value", "status", "expectedCloseDate"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body?.[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (req.body && req.body.customer !== undefined) {
            const customerCheck = await validateCustomerRef(req.body.customer);
            if (!customerCheck.ok) {
                return res.status(customerCheck.status).json({
                    success: false,
                    message: customerCheck.message,
                    errors: customerCheck.errors,
                });
            }
            updates.customer = customerCheck.value;
        }

        const deal = await Deal.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: "after",
            runValidators: true,
        }).populate("customer", "fullName email customerId status");

        if (!deal) {
            return res.status(404).json({
                success: false,
                message: "Deal not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Deal updated successfully",
            data: deal,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a deal
// @route   DELETE /api/deals/:id
const deleteDeal = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid deal ID format",
            });
        }

        const deal = await Deal.findByIdAndDelete(req.params.id);
        if (!deal) {
            return res.status(404).json({
                success: false,
                message: "Deal not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Deal deleted successfully",
            data: deal,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDeals,
    createDeal,
    updateDeal,
    deleteDeal,
};
