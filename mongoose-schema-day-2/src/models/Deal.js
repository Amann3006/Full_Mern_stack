const mongoose = require("mongoose");

const DEAL_STATUSES = ["new", "qualified", "proposal", "negotiation", "won", "lost"];

const dealSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Deal title is required"],
            trim: true,
            minlength: [2, "Deal title must be at least 2 characters long"],
        },
        value: {
            type: Number,
            required: [true, "Deal value is required"],
            min: [0, "Deal value cannot be negative"],
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: [true, "Associated customer is required"],
        },
        status: {
            type: String,
            enum: {
                values: DEAL_STATUSES,
                message: `Deal status must be one of: ${DEAL_STATUSES.join(", ")}`,
            },
            default: "new",
        },
        expectedCloseDate: {
            type: Date,
            required: [true, "Expected closing date is required"],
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

dealSchema.index({ status: 1, expectedCloseDate: 1 });
dealSchema.index({ customer: 1 });

const Deal = mongoose.model("Deal", dealSchema);

module.exports = Deal;
module.exports.DEAL_STATUSES = DEAL_STATUSES;
