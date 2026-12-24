const mongoose = require("mongoose");

const companySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Company name is required"],
            trim: true,
            minlength: [2, "Company name must be at least 2 characters long"],
            unique: true,
        },
        industry: {
            type: String,
            required: [true, "Industry is required"],
            trim: true,
        },
        website: {
            type: String,
            trim: true,
            default: "",
            match: [
                /^$|^https?:\/\/[^\s$.?#].[^\s]*$/i,
                "Please provide a valid website URL (starting with http:// or https://)",
            ],
        },
        address: {
            type: String,
            trim: true,
            default: "",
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

// Virtual populate: dynamically retrieves customers referencing this company
// Avoids storing a duplicated array of customer IDs on the company document
companySchema.virtual("customers", {
    ref: "Customer",
    localField: "_id",
    foreignField: "company",
});

const Company = mongoose.model("Company", companySchema);

module.exports = Company;
