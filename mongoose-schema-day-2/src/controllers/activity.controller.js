const Activity = require("../models/Activity");
const { ACTIVITY_TYPES } = require("../models/Activity");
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

// @desc    Get activities with search, type/customer filters, sorting, and pagination
// @route   GET /api/activities
const getActivities = async (req, res, next) => {
    try {
        const { search, type, customer } = req.query || {};
        const filter = {};

        if (typeof search === "string" && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [{ title: regex }, { description: regex }];
        }

        if (typeof type === "string" && type.trim() && type !== "all") {
            if (!ACTIVITY_TYPES.includes(type)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid activity type. Allowed: ${ACTIVITY_TYPES.join(", ")}`,
                });
            }
            filter.type = type;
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
            ["title", "type", "activityDate", "createdAt"],
            "activityDate"
        );

        const [activities, totalRecords] = await Promise.all([
            Activity.find(filter)
                .populate("customer", "fullName email customerId")
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Activity.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: activities,
            pagination: buildPaginationMeta(page, limit, totalRecords),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new activity
// @route   POST /api/activities
const createActivity = async (req, res, next) => {
    try {
        const { title, type, description, customer, activityDate } = req.body || {};

        const customerCheck = await validateCustomerRef(customer);
        if (!customerCheck.ok) {
            return res.status(customerCheck.status).json({
                success: false,
                message: customerCheck.message,
                errors: customerCheck.errors,
            });
        }

        const activity = await Activity.create({
            title,
            type,
            description,
            customer: customerCheck.value,
            ...(activityDate ? { activityDate } : {}),
        });

        await activity.populate("customer", "fullName email customerId");

        return res.status(201).json({
            success: true,
            message: "Activity created successfully",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update an activity
// @route   PUT /api/activities/:id
// @route   PATCH /api/activities/:id
const updateActivity = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid activity ID format",
            });
        }

        const allowedFields = ["title", "type", "description", "activityDate"];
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

        const activity = await Activity.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: "after",
            runValidators: true,
        }).populate("customer", "fullName email customerId");

        if (!activity) {
            return res.status(404).json({
                success: false,
                message: "Activity not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Activity updated successfully",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete an activity
// @route   DELETE /api/activities/:id
const deleteActivity = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid activity ID format",
            });
        }

        const activity = await Activity.findByIdAndDelete(req.params.id);
        if (!activity) {
            return res.status(404).json({
                success: false,
                message: "Activity not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Activity deleted successfully",
            data: activity,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getActivities,
    createActivity,
    updateActivity,
    deleteActivity,
};
