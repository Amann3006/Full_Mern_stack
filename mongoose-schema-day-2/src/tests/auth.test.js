process.env.JWT_SECRET = "test-jwt-secret-key-for-automated-tests-only-12345";
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = "test";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const mockBcrypt = require("bcrypt");

// In-memory store backing the mocked Mongoose User model
const mockUsers = [];
let mockIdCounter = 1;

const mockMakeDoc = (raw) => {
    const doc = {
        ...raw,
        get fullName() {
            return [this.firstName, this.lastName].filter(Boolean).join(" ");
        },
        async comparePassword(candidate) {
            if (!this.password || !candidate) return false;
            return mockBcrypt.compare(candidate, this.password);
        },
        toJSON() {
            const copy = {
                _id: this._id,
                id: this._id,
                firstName: this.firstName,
                lastName: this.lastName,
                fullName: [this.firstName, this.lastName].filter(Boolean).join(" "),
                email: this.email,
                age: this.age,
                role: this.role,
                isActive: this.isActive,
                createdAt: this.createdAt,
                updatedAt: this.updatedAt,
            };
            return copy;
        },
    };
    return doc;
};

const mockStripPassword = (doc) => {
    if (!doc) return null;
    const copy = mockMakeDoc(doc);
    delete copy.password;
    return copy;
};

jest.mock("../models/User", () => {
    const findOne = jest.fn((query) => {
        const match = mockUsers.find((u) => u.email === query.email) || null;
        const resultObj = match ? mockMakeDoc(match) : null;
        const chain = {
            select: jest.fn((fields) => {
                if (!resultObj) return Promise.resolve(null);
                if (typeof fields === "string" && fields.includes("+password")) {
                    return Promise.resolve(resultObj);
                }
                return Promise.resolve(mockStripPassword(resultObj));
            }),
            then: (resolve, reject) =>
                Promise.resolve(resultObj ? mockStripPassword(resultObj) : null).then(
                    resolve,
                    reject
                ),
        };
        return chain;
    });

    const findById = jest.fn((id) => {
        const match = mockUsers.find((u) => u._id === id) || null;
        const resultObj = match ? mockMakeDoc(match) : null;
        const chain = {
            select: jest.fn(() =>
                Promise.resolve(resultObj ? mockStripPassword(resultObj) : null)
            ),
            then: (resolve, reject) =>
                Promise.resolve(resultObj ? mockStripPassword(resultObj) : null).then(
                    resolve,
                    reject
                ),
        };
        return chain;
    });

    const find = jest.fn((filter = {}) => {
        let list = [...mockUsers];
        if (filter.$or && Array.isArray(filter.$or)) {
            list = list.filter((u) =>
                filter.$or.some((cond) => {
                    const [key, regex] = Object.entries(cond)[0];
                    return regex.test(String(u[key] || ""));
                })
            );
        }
        return {
            sort: jest.fn(() =>
                Promise.resolve(list.map((item) => mockStripPassword(item)))
            ),
        };
    });

    const create = jest.fn(async (data) => {
        const exists = mockUsers.find(
            (u) => u.email === String(data.email || "").toLowerCase()
        );
        if (exists) {
            const err = new Error("Duplicate key");
            err.code = 11000;
            err.keyValue = { email: data.email };
            throw err;
        }

        if (data.age !== undefined && (Number(data.age) < 18 || Number(data.age) > 100)) {
            const err = new Error("Validation failed");
            err.name = "ValidationError";
            err.errors = {
                age: { message: "Age must be between 18 and 100", name: "ValidatorError" },
            };
            throw err;
        }

        const now = new Date().toISOString();
        const hashedPassword = data.password
            ? await mockBcrypt.hash(data.password, 4)
            : undefined;

        const record = {
            _id: `67000000000000000000000${mockIdCounter++}`,
            firstName: String(data.firstName || "").trim(),
            lastName: String(data.lastName || "").trim(),
            email: String(data.email || "").trim().toLowerCase(),
            ...(hashedPassword ? { password: hashedPassword } : {}),
            ...(data.age !== undefined ? { age: Number(data.age) } : {}),
            role: data.role || "user",
            isActive: data.isActive !== undefined ? data.isActive : true,
            createdAt: now,
            updatedAt: now,
        };

        mockUsers.push(record);
        return mockStripPassword(record);
    });

    const findByIdAndUpdate = jest.fn(async (id, updates) => {
        const index = mockUsers.findIndex((u) => u._id === id);
        if (index === -1) return null;
        mockUsers[index] = {
            ...mockUsers[index],
            ...updates,
            updatedAt: new Date().toISOString(),
        };
        return mockStripPassword(mockUsers[index]);
    });

    const findByIdAndDelete = jest.fn(async (id) => {
        const index = mockUsers.findIndex((u) => u._id === id);
        if (index === -1) return null;
        const [removed] = mockUsers.splice(index, 1);
        return mockStripPassword(removed);
    });

    return {
        findOne,
        findById,
        find,
        create,
        findByIdAndUpdate,
        findByIdAndDelete,
    };
});

const app = require("../app");

const extractTokenCookie = (res) => {
    const cookies = res.headers["set-cookie"] || [];
    const tokenCookie = cookies.find((c) => c.startsWith("token="));
    if (!tokenCookie) return null;
    const rawPair = tokenCookie.split(";")[0];
    return {
        raw: tokenCookie,
        pair: rawPair,
        value: rawPair.slice("token=".length),
    };
};

describe("Day 3 Authentication & JWT Middleware API", () => {
    beforeEach(() => {
        mockUsers.length = 0;
        mockIdCounter = 1;
        jest.clearAllMocks();
    });

    describe("POST /api/auth/signup", () => {
        it("registers a new user, hashes the password, omits password in response, and sets an HTTP-only cookie", async () => {
            const res = await request(app).post("/api/auth/signup").send({
                name: "Aarav Sharma",
                email: "aarav@example.com",
                password: "Password123",
                confirmPassword: "Password123",
            });

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.user.email).toBe("aarav@example.com");
            expect(res.body.user.fullName).toBe("Aarav Sharma");
            expect(res.body.user.password).toBeUndefined();

            // Verify password stored in DB is hashed, not plain text
            expect(mockUsers).toHaveLength(1);
            expect(mockUsers[0].password).not.toBe("Password123");
            const matches = await mockBcrypt.compare("Password123", mockUsers[0].password);
            expect(matches).toBe(true);

            // Verify HTTP-only cookie set
            const cookie = extractTokenCookie(res);
            expect(cookie).not.toBeNull();
            expect(cookie.raw).toMatch(/HttpOnly/i);
            expect(cookie.raw).toMatch(/SameSite=Lax/i);
        });

        it("rejects duplicate email registration with 409 Conflict", async () => {
            await request(app).post("/api/auth/signup").send({
                name: "Aarav Sharma",
                email: "aarav@example.com",
                password: "Password123",
                confirmPassword: "Password123",
            });

            const res = await request(app).post("/api/auth/signup").send({
                name: "Duplicate User",
                email: "AARAV@example.com",
                password: "Password123",
                confirmPassword: "Password123",
            });

            expect(res.status).toBe(409);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/already exists/i);
        });

        it("returns field-level validation errors for invalid signup payload", async () => {
            const res = await request(app).post("/api/auth/signup").send({
                name: "",
                email: "not-an-email",
                password: "123",
                confirmPassword: "456",
            });

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.errors).toEqual(
                expect.objectContaining({
                    name: expect.any(String),
                    email: expect.any(String),
                    password: expect.any(String),
                    confirmPassword: expect.any(String),
                })
            );
        });
    });

    describe("POST /api/auth/login", () => {
        beforeEach(async () => {
            await request(app).post("/api/auth/signup").send({
                name: "Priya Nair",
                email: "priya@example.com",
                password: "SecurePassword1",
                confirmPassword: "SecurePassword1",
            });
        });

        it("authenticates valid credentials and issues an HTTP-only JWT cookie", async () => {
            const res = await request(app).post("/api/auth/login").send({
                email: "priya@example.com",
                password: "SecurePassword1",
            });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.user.email).toBe("priya@example.com");
            expect(res.body.user.password).toBeUndefined();

            const cookie = extractTokenCookie(res);
            expect(cookie).not.toBeNull();
            expect(cookie.raw).toMatch(/HttpOnly/i);
        });

        it("rejects incorrect password with 401 and does not set a cookie", async () => {
            const res = await request(app).post("/api/auth/login").send({
                email: "priya@example.com",
                password: "WrongPassword!",
            });

            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/invalid email or password/i);
            expect(extractTokenCookie(res)).toBeNull();
        });

        it("rejects unknown email with 401 without revealing account existence", async () => {
            const res = await request(app).post("/api/auth/login").send({
                email: "nobody@example.com",
                password: "SecurePassword1",
            });

            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/invalid email or password/i);
        });
    });

    describe("JWT Middleware & Protected Routes", () => {
        let userCookiePair;
        let validToken;

        beforeEach(async () => {
            const signupRes = await request(app).post("/api/auth/signup").send({
                name: "Rohan Verma",
                email: "rohan@example.com",
                password: "StrongPassword9",
                confirmPassword: "StrongPassword9",
            });
            const cookie = extractTokenCookie(signupRes);
            userCookiePair = cookie.pair;
            validToken = cookie.value;
        });

        it("rejects access to /api/auth/me when JWT is missing", async () => {
            const res = await request(app).get("/api/auth/me");
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/authentication required/i);
        });

        it("rejects access when JWT is invalid or tampered", async () => {
            const res = await request(app)
                .get("/api/auth/me")
                .set("Cookie", "token=invalid.tampered.jwt");

            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/invalid authentication token/i);
        });

        it("rejects access when JWT is expired", async () => {
            const expiredToken = jwt.sign(
                { id: mockUsers[0]._id },
                process.env.JWT_SECRET,
                { expiresIn: "-10s" }
            );

            const res = await request(app)
                .get("/api/auth/me")
                .set("Cookie", `token=${expiredToken}`);

            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/expired/i);
        });

        it("allows access to /api/auth/me and /api/users with valid HTTP-only cookie", async () => {
            const meRes = await request(app)
                .get("/api/auth/me")
                .set("Cookie", userCookiePair);

            expect(meRes.status).toBe(200);
            expect(meRes.body.success).toBe(true);
            expect(meRes.body.user.email).toBe("rohan@example.com");

            const usersRes = await request(app)
                .get("/api/users")
                .set("Cookie", userCookiePair);

            expect(usersRes.status).toBe(200);
            expect(usersRes.body.success).toBe(true);
            expect(usersRes.body.count).toBe(1);
        });

        it("allows access with valid Authorization Bearer header", async () => {
            const res = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${validToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.user.email).toBe("rohan@example.com");
        });

        it("rejects all unauthenticated requests to protected /api/users endpoints", async () => {
            const getRes = await request(app).get("/api/users");
            const postRes = await request(app).post("/api/users").send({
                firstName: "Test",
                lastName: "User",
                email: "test@example.com",
                age: 25,
            });
            const putRes = await request(app)
                .put(`/api/users/${mockUsers[0]._id}`)
                .send({ firstName: "Updated" });
            const deleteRes = await request(app).delete(
                `/api/users/${mockUsers[0]._id}`
            );

            expect(getRes.status).toBe(401);
            expect(postRes.status).toBe(401);
            expect(putRes.status).toBe(401);
            expect(deleteRes.status).toBe(401);
        });

        it("supports authenticated CRUD and search on /api/users while preserving Day 2 validation", async () => {
            // Missing required age should return 400
            const invalidCreate = await request(app)
                .post("/api/users")
                .set("Cookie", userCookiePair)
                .send({
                    firstName: "Meera",
                    lastName: "Patel",
                    email: "meera@example.com",
                });
            expect(invalidCreate.status).toBe(400);
            expect(invalidCreate.body.errors.age).toBeDefined();

            // Valid create
            const createRes = await request(app)
                .post("/api/users")
                .set("Cookie", userCookiePair)
                .send({
                    firstName: "Meera",
                    lastName: "Patel",
                    email: "meera@example.com",
                    age: 27,
                    isActive: true,
                });
            expect(createRes.status).toBe(201);
            expect(createRes.body.data.fullName).toBe("Meera Patel");
            expect(createRes.body.data.password).toBeUndefined();

            // Search
            const searchRes = await request(app)
                .get("/api/users?search=meera")
                .set("Cookie", userCookiePair);
            expect(searchRes.status).toBe(200);
            expect(searchRes.body.count).toBe(1);

            // Update
            const userId = createRes.body.data._id;
            const updateRes = await request(app)
                .put(`/api/users/${userId}`)
                .set("Cookie", userCookiePair)
                .send({ age: 28, isActive: false });
            expect(updateRes.status).toBe(200);
            expect(updateRes.body.data.age).toBe(28);
            expect(updateRes.body.data.isActive).toBe(false);

            // Delete
            const deleteRes = await request(app)
                .delete(`/api/users/${userId}`)
                .set("Cookie", userCookiePair);
            expect(deleteRes.status).toBe(200);
            expect(deleteRes.body.success).toBe(true);
        });
    });

    describe("POST /api/auth/logout", () => {
        it("clears the authentication cookie on logout", async () => {
            const res = await request(app).post("/api/auth/logout");

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);

            const cookie = extractTokenCookie(res);
            expect(cookie).not.toBeNull();
            expect(cookie.value).toBe("");
            expect(cookie.raw).toMatch(/Expires=Thu, 01 Jan 1970/i);
        });
    });
});
