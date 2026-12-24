const Customer = require("../models/Customer");
const { CUSTOMER_STATUSES } = require("../models/Customer");
const Company = require("../models/Company");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");
const {
    escapeRegex,
    isValidObjectId,
    parsePagination,
    parseSort,
    buildPaginationMeta,
} = require("../utils/queryHelper");

const validateCompanyRef = async (companyId) => {
    if (!companyId) return { ok: true, value: null };
    if (!isValidObjectId(companyId)) {
        return {
            ok: false,
            status: 400,
            message: "Invalid company ID format",
            errors: { company: "Please select a valid company" },
        };
    }
    const exists = await Company.findById(companyId).select("_id");
    if (!exists) {
        return {
            ok: false,
            status: 400,
            message: "Referenced company does not exist",
            errors: { company: "Selected company does not exist" },
        };
    }
    return { ok: true, value: companyId };
};

// @desc    Get customers with search, status/company filters, sorting, and pagination
// @route   GET /api/customers
const getCustomers = async (req, res, next) => {
    try {
        const { search, status, company } = req.query || {};
        const filter = {};

        if (typeof search === "string" && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [
                { fullName: regex },
                { email: regex },
                { phone: regex },
                { customerId: regex },
            ];
        }

        if (typeof status === "string" && status.trim() && status !== "all") {
            if (!CUSTOMER_STATUSES.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status filter. Allowed: ${CUSTOMER_STATUSES.join(", ")}`,
                });
            }
            filter.status = status;
        }

        if (typeof company === "string" && company.trim() && company !== "all") {
            if (!isValidObjectId(company)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid company ID format",
                });
            }
            filter.company = company;
        }

        const { page, limit, skip } = parsePagination(req.query, 10);
        const sort = parseSort(
            req.query,
            ["fullName", "email", "status", "customerId", "createdAt"],
            "createdAt"
        );

        const [customers, totalRecords] = await Promise.all([
            Customer.find(filter)
                .populate("company", "name industry website")
                .sort(sort)
                .skip(skip)
                .limit(limit),
            Customer.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            data: customers,
            pagination: buildPaginationMeta(page, limit, totalRecords),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single customer details with populated company, deals, and activities
// @route   GET /api/customers/:id
const getCustomerById = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID format",
            });
        }

        const customer = await Customer.findById(req.params.id).populate(
            "company",
            "name industry website address"
        );

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        const [deals, activities] = await Promise.all([
            Deal.find({ customer: customer._id }).sort({ expectedCloseDate: 1 }),
            Activity.find({ customer: customer._id }).sort({ activityDate: -1, createdAt: -1 }),
        ]);

        return res.status(200).json({
            success: true,
            data: {
                ...customer.toJSON(),
                deals,
                activities,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create a new customer
// @route   POST /api/customers
const createCustomer = async (req, res, next) => {
    try {
        const { fullName, email, phone, company, status } = req.body || {};

        const companyCheck = await validateCompanyRef(company);
        if (!companyCheck.ok) {
            return res.status(companyCheck.status).json({
                success: false,
                message: companyCheck.message,
                errors: companyCheck.errors,
            });
        }

        const customer = await Customer.create({
            fullName,
            email,
            phone,
            company: companyCheck.value,
            status,
        });

        await customer.populate("company", "name industry website");

        return res.status(201).json({
            success: true,
            message: "Customer created successfully",
            data: customer,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update a customer by ID
// @route   PUT /api/customers/:id
// @route   PATCH /api/customers/:id
const updateCustomer = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID format",
            });
        }

        const allowedFields = ["fullName", "email", "phone", "status"];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body?.[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (req.body && Object.prototype.hasOwnProperty.call(req.body, "company")) {
            const companyCheck = await validateCompanyRef(req.body.company);
            if (!companyCheck.ok) {
                return res.status(companyCheck.status).json({
                    success: false,
                    message: companyCheck.message,
                    errors: companyCheck.errors,
                });
            }
            updates.company = companyCheck.value;
        }

        const customer = await Customer.findByIdAndUpdate(req.params.id, updates, {
            returnDocument: "after",
            runValidators: true,
        }).populate("company", "name industry website");

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Customer updated successfully",
            data: customer,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a customer and clean up associated deals and activities
// @route   DELETE /api/customers/:id
const deleteCustomer = async (req, res, next) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID format",
            });
        }

        const customer = await Customer.findByIdAndDelete(req.params.id);
        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found",
            });
        }

        await Promise.all([
            Deal.deleteMany({ customer: customer._id }),
            Activity.deleteMany({ customer: customer._id }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Customer deleted successfully",
            data: customer,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCustomers,
    getCustomerById,
    createCustomer,
    updateCustomer,
    deleteCustomer,
};
