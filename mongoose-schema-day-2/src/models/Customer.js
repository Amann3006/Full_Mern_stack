const crypto = require("crypto");
const mongoose = require("mongoose");

const CUSTOMER_STATUSES = ["lead", "prospect", "active", "inactive"];

const generateCustomerId = () => {
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `CUST-${suffix}`;
};

const customerSchema = new mongoose.Schema(
    {
        customerId: {
            type: String,
            unique: true,
            trim: true,
            default: generateCustomerId,
        },
        fullName: {
            type: String,
            required: [true, "Full name is required"],
            trim: true,
            minlength: [2, "Full name must be at least 2 characters long"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please provide a valid email address",
            ],
        },
        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            match: [
                /^[+]?[\d\s\-()]{7,20}$/,
                "Please provide a valid phone number",
            ],
        },
        company: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Company",
            default: null,
        },
        status: {
            type: String,
            enum: {
                values: CUSTOMER_STATUSES,
                message: `Status must be one of: ${CUSTOMER_STATUSES.join(", ")}`,
            },
            default: "active",
        },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (_doc, ret) => {
                delete ret.__v;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
            transform: (_doc, ret) => {
                delete ret.__v;
                return ret;
            },
        },
    }
);

customerSchema.index({ status: 1, createdAt: -1 });
customerSchema.index({ fullName: "text", email: "text" });

const Customer = mongoose.model("Customer", customerSchema);

module.exports = Customer;
module.exports.CUSTOMER_STATUSES = CUSTOMER_STATUSES;
