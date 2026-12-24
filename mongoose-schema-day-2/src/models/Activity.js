const mongoose = require("mongoose");

const ACTIVITY_TYPES = ["call", "email", "meeting", "note", "task"];

const activitySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Activity title is required"],
            trim: true,
            minlength: [2, "Activity title must be at least 2 characters long"],
        },
        type: {
            type: String,
            enum: {
                values: ACTIVITY_TYPES,
                message: `Activity type must be one of: ${ACTIVITY_TYPES.join(", ")}`,
            },
            default: "note",
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: [true, "Associated customer is required"],
        },
        activityDate: {
            type: Date,
            default: Date.now,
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

activitySchema.index({ customer: 1, activityDate: -1 });
activitySchema.index({ type: 1 });

const Activity = mongoose.model("Activity", activitySchema);

module.exports = Activity;
module.exports.ACTIVITY_TYPES = ACTIVITY_TYPES;
