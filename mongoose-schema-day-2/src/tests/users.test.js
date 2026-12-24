process.env.JWT_SECRET = "test-jwt-secret-key-for-users-crud-tests-12345";
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = "test";

const request = require("supertest");
const jwt = require("jsonwebtoken");

const mockRecords = [];
let mockNextId = 1;

const mockFormatDoc = (raw) => ({
    ...raw,
    fullName: [raw.firstName, raw.lastName].filter(Boolean).join(" "),
    toJSON() {
        const copy = { ...this };
        delete copy.password;
        delete copy.__v;
        return copy;
    },
});

jest.mock("../models/User", () => {
    const findById = jest.fn((id) => {
        const match = mockRecords.find((u) => u._id === id) || null;
        const formatted = match ? mockFormatDoc(match) : null;
        return {
            select: jest.fn(() => Promise.resolve(formatted)),
            then: (resolve, reject) => Promise.resolve(formatted).then(resolve, reject),
        };
    });

    const countDocuments = jest.fn(async (filter = {}) => {
        return mockRecords.filter((u) =>
            Object.entries(filter).every(([k, v]) => u[k] === v)
        ).length;
    });

    const find = jest.fn((filter = {}) => {
        const matched = mockRecords.filter((u) => {
            if (filter.$or) {
                const ok = filter.$or.some((cond) => {
                    const [field, regex] = Object.entries(cond)[0];
                    return regex.test(String(u[field] || ""));
                });
                if (!ok) return false;
            }
            if (filter.isActive !== undefined && u.isActive !== filter.isActive) {
                return false;
            }
            if (filter.role && u.role !== filter.role) {
                return false;
            }
            return true;
        });

        const formattedList = matched.map(mockFormatDoc);
        return {
            sort: jest.fn(() => ({
                limit: jest.fn((n) => Promise.resolve(formattedList.slice(0, n))),
                then: (resolve, reject) =>
                    Promise.resolve(formattedList).then(resolve, reject),
            })),
        };
    });

    const create = jest.fn(async (data) => {
        const errors = {};
        if (!data.firstName || !String(data.firstName).trim()) {
            errors.firstName = { message: "First name is required", name: "ValidatorError" };
        }
        if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
            errors.email = {
                message: "Please provide a valid email address",
                name: "ValidatorError",
            };
        }
        if (
            data.age === undefined ||
            Number.isNaN(Number(data.age)) ||
            Number(data.age) < 18 ||
            Number(data.age) > 100
        ) {
            errors.age = { message: "Age must be between 18 and 100", name: "ValidatorError" };
        }
        if (Object.keys(errors).length > 0) {
            const err = new Error("Validation failed");
            err.name = "ValidationError";
            err.errors = errors;
            throw err;
        }

        const normalizedEmail = String(data.email).trim().toLowerCase();
        if (mockRecords.some((u) => u.email === normalizedEmail)) {
            const err = new Error("Duplicate key");
            err.code = 11000;
            err.keyValue = { email: normalizedEmail };
            throw err;
        }

        const now = new Date().toISOString();
        const record = {
            _id: `67110000000000000000000${mockNextId++}`,
            firstName: String(data.firstName).trim(),
            lastName: String(data.lastName || "").trim(),
            email: normalizedEmail,
            age: Number(data.age),
            role: data.role || "user",
            isActive: data.isActive !== undefined ? data.isActive : true,
            createdAt: now,
            updatedAt: now,
        };
        mockRecords.push(record);
        return mockFormatDoc(record);
    });

    const findByIdAndUpdate = jest.fn(async (id, updates) => {
        const index = mockRecords.findIndex((u) => u._id === id);
        if (index === -1) return null;
        if (updates.age !== undefined && (Number(updates.age) < 18 || Number(updates.age) > 100)) {
            const err = new Error("Validation failed");
            err.name = "ValidationError";
            err.errors = {
                age: { message: "Age must be between 18 and 100", name: "ValidatorError" },
            };
            throw err;
        }
        mockRecords[index] = {
            ...mockRecords[index],
            ...updates,
            updatedAt: new Date().toISOString(),
        };
        return mockFormatDoc(mockRecords[index]);
    });

    const findByIdAndDelete = jest.fn(async (id) => {
        const index = mockRecords.findIndex((u) => u._id === id);
        if (index === -1) return null;
        const [removed] = mockRecords.splice(index, 1);
        return mockFormatDoc(removed);
    });

    return {
        findById,
        countDocuments,
        find,
        create,
        findByIdAndUpdate,
        findByIdAndDelete,
    };
});

const User = require("../models/User");
const app = require("../app");

describe("Day 3 User CRUD, Stats, Filters & Error Handling API", () => {
    let authHeader;
    let seedAdminId;
    let consoleErrorSpy;

    beforeEach(() => {
        mockRecords.length = 0;
        mockNextId = 1;
        jest.clearAllMocks();
        consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

        const now = new Date().toISOString();
        seedAdminId = "671100000000000000000000";
        mockRecords.push(
            {
                _id: seedAdminId,
                firstName: "Aarav",
                lastName: "Sharma",
                email: "aarav@example.com",
                age: 29,
                role: "admin",
                isActive: true,
                createdAt: now,
                updatedAt: now,
            },
            {
                _id: "671100000000000000000099",
                firstName: "Meera",
                lastName: "Patel",
                email: "meera@example.com",
                age: 24,
                role: "user",
                isActive: false,
                createdAt: now,
                updatedAt: now,
            }
        );

        const token = jwt.sign({ id: seedAdminId }, process.env.JWT_SECRET, {
            expiresIn: "1h",
        });
        authHeader = `Bearer ${token}`;
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it("GET /api/users returns all records and supports search, status, and role filters", async () => {
        const allRes = await request(app)
            .get("/api/users")
            .set("Authorization", authHeader);
        expect(allRes.status).toBe(200);
        expect(allRes.body.success).toBe(true);
        expect(allRes.body.count).toBe(2);

        const inactiveRes = await request(app)
            .get("/api/users?status=inactive")
            .set("Authorization", authHeader);
        expect(inactiveRes.status).toBe(200);
        expect(inactiveRes.body.count).toBe(1);
        expect(inactiveRes.body.data[0].email).toBe("meera@example.com");

        const roleRes = await request(app)
            .get("/api/users?role=admin&search=aarav")
            .set("Authorization", authHeader);
        expect(roleRes.status).toBe(200);
        expect(roleRes.body.count).toBe(1);
        expect(roleRes.body.data[0].firstName).toBe("Aarav");
    });

    it("GET /api/users/stats returns live aggregated dashboard statistics", async () => {
        const res = await request(app)
            .get("/api/users/stats")
            .set("Authorization", authHeader);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.totalUsers).toBe(2);
        expect(res.body.data.activeUsers).toBe(1);
        expect(res.body.data.inactiveUsers).toBe(1);
        expect(res.body.data.adminUsers).toBe(1);
        expect(res.body.data.recentUsers).toHaveLength(2);
    });

    it("POST /api/users creates a new user record and returns 201", async () => {
        const res = await request(app)
            .post("/api/users")
            .set("Authorization", authHeader)
            .send({
                firstName: "Priya",
                lastName: "Nair",
                email: "priya@example.com",
                age: 26,
                role: "user",
                isActive: true,
            });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.fullName).toBe("Priya Nair");
        expect(mockRecords).toHaveLength(3);
    });

    it("POST /api/users returns 400 validation errors for invalid input and 409 for duplicate email", async () => {
        const invalidRes = await request(app)
            .post("/api/users")
            .set("Authorization", authHeader)
            .send({
                firstName: "",
                lastName: "Test",
                email: "bad-email",
                age: 14,
            });

        expect(invalidRes.status).toBe(400);
        expect(invalidRes.body.success).toBe(false);
        expect(invalidRes.body.errors).toEqual(
            expect.objectContaining({
                firstName: expect.any(String),
                email: expect.any(String),
                age: expect.any(String),
            })
        );

        const dupRes = await request(app)
            .post("/api/users")
            .set("Authorization", authHeader)
            .send({
                firstName: "Another",
                lastName: "Aarav",
                email: "aarav@example.com",
                age: 30,
            });
        expect(dupRes.status).toBe(409);
        expect(dupRes.body.message).toMatch(/already exists/i);
    });

    it("PUT and PATCH /api/users/:id update an existing record cleanly", async () => {
        const putRes = await request(app)
            .put("/api/users/671100000000000000000099")
            .set("Authorization", authHeader)
            .send({ age: 25 });
        expect(putRes.status).toBe(200);
        expect(putRes.body.data.age).toBe(25);

        const patchRes = await request(app)
            .patch("/api/users/671100000000000000000099")
            .set("Authorization", authHeader)
            .send({ isActive: true });
        expect(patchRes.status).toBe(200);
        expect(patchRes.body.data.isActive).toBe(true);
    });

    it("DELETE /api/users/:id removes an existing record", async () => {
        const res = await request(app)
            .delete("/api/users/671100000000000000000099")
            .set("Authorization", authHeader);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(mockRecords).toHaveLength(1);
    });

    it("returns HTTP 404 when fetching, updating, or deleting a missing user", async () => {
        const missingId = "671199999999999999999999";

        const getRes = await request(app)
            .get(`/api/users/${missingId}`)
            .set("Authorization", authHeader);
        const patchRes = await request(app)
            .patch(`/api/users/${missingId}`)
            .set("Authorization", authHeader)
            .send({ age: 30 });
        const deleteRes = await request(app)
            .delete(`/api/users/${missingId}`)
            .set("Authorization", authHeader);

        expect(getRes.status).toBe(404);
        expect(patchRes.status).toBe(404);
        expect(deleteRes.status).toBe(404);
    });

    it("handles unexpected server errors safely with HTTP 500 without leaking internals", async () => {
        const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        User.find.mockImplementationOnce(() => {
            throw new Error("Simulated database crash with secret internal details");
        });

        const res = await request(app)
            .get("/api/users")
            .set("Authorization", authHeader);

        expect(res.status).toBe(500);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toBe("Internal server error");
        expect(JSON.stringify(res.body)).not.toMatch(/secret internal details/i);
        consoleSpy.mockRestore();
    });
});
