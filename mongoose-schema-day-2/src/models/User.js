const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: [true, "First name is required"],
            trim: true,
        },
        lastName: {
            type: String,
            default: "",
            trim: true,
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
        password: {
            type: String,
            minlength: [6, "Password must be at least 6 characters long"],
            select: false,
        },
        age: {
            type: Number,
            min: [18, "Age must be at least 18"],
            max: [100, "Age cannot exceed 100"],
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user",
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (_doc, ret) => {
                delete ret.password;
                delete ret.__v;
                return ret;
            },
        },
        toObject: {
            virtuals: true,
            transform: (_doc, ret) => {
                delete ret.password;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Virtual property: computed on the fly, NOT stored in MongoDB
userSchema.virtual("fullName").get(function () {
    return [this.firstName, this.lastName].filter(Boolean).join(" ");
});

// Hash password before saving whenever it is new or modified (Mongoose 9 async hook)
userSchema.pre("save", async function () {
    if (!this.password || !this.isModified("password")) {
        return;
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    this.password = await bcrypt.hash(this.password, salt);
});

// Instance method to compare plain-text password with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password || !candidatePassword) {
        return false;
    }
    return bcrypt.compare(candidatePassword, this.password);
};

// Compile model AFTER defining fields, options, virtuals, hooks, and methods
const User = mongoose.model("User", userSchema);

module.exports = User;