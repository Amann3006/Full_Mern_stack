process.env.JWT_SECRET = "test-jwt-secret-key-for-crm-tests-123456";
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = "test";

const request = require("supertest");
const jwt = require("jsonwebtoken");

// In-memory mock collections using valid 24-hex ObjectId strings
const mockCompanies = [];
const mockCustomers = [];
const mockDeals = [];
const mockActivities = [];
let mockSeq = 1;
const mockOid = (prefix) => `${prefix}${String(mockSeq++).padStart(16, "0")}`;

const mockAttachDoc = (raw, extra = {}) => ({
    ...raw,
    ...extra,
    async populate() {
        return this;
    },
    toJSON() {
        const copy = { ...this };
        delete copy.populate;
        delete copy.toJSON;
        return copy;
    },
});

const mockMatchFilter = (item, filter = {}) => {
    for (const [key, val] of Object.entries(filter)) {
        if (key === "$or") {
            if (!val.some((cond) => mockMatchFilter(item, cond))) return false;
        } else if (val instanceof RegExp) {
            if (!val.test(String(item[key] || ""))) return false;
        } else if (val && typeof val === "object" && "$nin" in val) {
            if (val.$nin.includes(item[key])) return false;
        } else if (item[key] !== val) {
            return false;
        }
    }
    return true;
};

const mockSortItems = (list, sortObj = {}) => {
    const entries = Object.entries(sortObj);
    if (!entries.length) return list;
    const [field, dir] = entries[0];
    return [...list].sort((a, b) => {
        const av = a[field] ?? "";
        const bv = b[field] ?? "";
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
    });
};

const mockMakeQuery = (items, mapFn) => {
    let sortObj = {};
    let skipCount = 0;
    let limitCount = items.length;
    const query = {
        populate: jest.fn(() => query),
        select: jest.fn(() => query),
        sort: jest.fn((s) => {
            sortObj = s;
            return query;
        }),
        skip: jest.fn((n) => {
            skipCount = n;
            return query;
        }),
        limit: jest.fn((n) => {
            limitCount = n;
            return query;
        }),
        then: (resolve, reject) => {
            const out = mockSortItems(items, sortObj)
                .slice(skipCount, skipCount + limitCount)
                .map(mapFn);
            return Promise.resolve(out).then(resolve, reject);
        },
    };
    return query;
};

const mockPopulateCompany = (c) => {
    const customers = mockCustomers
        .filter((cu) => cu.company === c._id)
        .map((cu) => ({
            _id: cu._id,
            fullName: cu.fullName,
            email: cu.email,
            status: cu.status,
            customerId: cu.customerId,
        }));
    return mockAttachDoc(c, { customers });
};

const mockPopulateCustomer = (cu) => {
    const company = cu.company
        ? mockCompanies.find((co) => co._id === cu.company) || null
        : null;
    return mockAttachDoc(cu, {
        company: company
            ? { _id: company._id, name: company.name, industry: company.industry, website: company.website }
            : null,
    });
};

const mockPopulateDeal = (d) => {
    const cust = mockCustomers.find((cu) => cu._id === d.customer) || null;
    return mockAttachDoc(d, {
        customer: cust
            ? { _id: cust._id, fullName: cust.fullName, email: cust.email, customerId: cust.customerId, status: cust.status }
            : null,
    });
};

const mockPopulateActivity = (a) => {
    const cust = mockCustomers.find((cu) => cu._id === a.customer) || null;
    return mockAttachDoc(a, {
        customer: cust
            ? { _id: cust._id, fullName: cust.fullName, email: cust.email, customerId: cust.customerId }
            : null,
    });
};

jest.mock("../models/User", () => ({
    findById: jest.fn((id) => ({
        select: jest.fn(() =>
            Promise.resolve({ _id: id, fullName: "Test Admin", email: "admin@test.com", role: "admin" })
        ),
    })),
}));

jest.mock("../models/Company", () => ({
    find: jest.fn((filter = {}) =>
        mockMakeQuery(
            mockCompanies.filter((c) => mockMatchFilter(c, filter)),
            mockPopulateCompany
        )
    ),
    findById: jest.fn((id) => {
        const found = mockCompanies.find((c) => c._id === id) || null;
        const doc = found ? mockPopulateCompany(found) : null;
        const q = {
            populate: jest.fn(() => Promise.resolve(doc)),
            select: jest.fn(() => Promise.resolve(found ? { _id: found._id } : null)),
            then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
        };
        return q;
    }),
    countDocuments: jest.fn(async (filter = {}) =>
        mockCompanies.filter((c) => mockMatchFilter(c, filter)).length
    ),
    create: jest.fn(async (data) => {
        if (!data.name || !data.industry) {
            const err = new Error("Validation failed");
            err.name = "ValidationError";
            err.errors = {
                ...(!data.name ? { name: { message: "Company name is required", name: "ValidatorError" } } : {}),
                ...(!data.industry ? { industry: { message: "Industry is required", name: "ValidatorError" } } : {}),
            };
            throw err;
        }
        const doc = {
            _id: mockOid("67200001"),
            name: data.name.trim(),
            industry: data.industry.trim(),
            website: data.website || "",
            address: data.address || "",
            createdAt: new Date().toISOString(),
        };
        mockCompanies.push(doc);
        return mockPopulateCompany(doc);
    }),
    findByIdAndUpdate: jest.fn((id, updates) => {
        const idx = mockCompanies.findIndex((c) => c._id === id);
        const doc = idx === -1 ? null : mockPopulateCompany((mockCompanies[idx] = { ...mockCompanies[idx], ...updates }));
        return {
            populate: jest.fn(() => Promise.resolve(doc)),
            then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
        };
    }),
    findByIdAndDelete: jest.fn(async (id) => {
        const idx = mockCompanies.findIndex((c) => c._id === id);
        if (idx === -1) return null;
        return mockCompanies.splice(idx, 1)[0];
    }),
}));

jest.mock("../models/Customer", () => {
    const CUSTOMER_STATUSES = ["lead", "prospect", "active", "inactive"];
    const model = {
        CUSTOMER_STATUSES,
        find: jest.fn((filter = {}) =>
            mockMakeQuery(
                mockCustomers.filter((c) => mockMatchFilter(c, filter)),
                mockPopulateCustomer
            )
        ),
        findById: jest.fn((id) => {
            const found = mockCustomers.find((c) => c._id === id) || null;
            const doc = found ? mockPopulateCustomer(found) : null;
            return {
                populate: jest.fn(() => Promise.resolve(doc)),
                select: jest.fn(() => Promise.resolve(found ? { _id: found._id } : null)),
                then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
            };
        }),
        countDocuments: jest.fn(async (filter = {}) =>
            mockCustomers.filter((c) => mockMatchFilter(c, filter)).length
        ),
        create: jest.fn(async (data) => {
            const errors = {};
            if (!data.fullName || String(data.fullName).trim().length < 2) {
                errors.fullName = { message: "Full name is required", name: "ValidatorError" };
            }
            if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
                errors.email = { message: "Please provide a valid email address", name: "ValidatorError" };
            }
            if (!data.phone || !/^[+]?[\d\s\-()]{7,20}$/.test(String(data.phone))) {
                errors.phone = { message: "Please provide a valid phone number", name: "ValidatorError" };
            }
            if (data.status && !CUSTOMER_STATUSES.includes(data.status)) {
                errors.status = { message: "Invalid status", name: "ValidatorError" };
            }
            if (Object.keys(errors).length) {
                const err = new Error("Validation failed");
                err.name = "ValidationError";
                err.errors = errors;
                throw err;
            }
            const email = String(data.email).trim().toLowerCase();
            if (mockCustomers.some((c) => c.email === email)) {
                const err = new Error("Duplicate key");
                err.code = 11000;
                err.keyValue = { email };
                throw err;
            }
            const raw = {
                _id: mockOid("67200002"),
                customerId: `CUST-${String(mockSeq).padStart(4, "0")}`,
                fullName: data.fullName.trim(),
                email,
                phone: data.phone.trim(),
                company: data.company || null,
                status: data.status || "active",
                createdAt: new Date(Date.now() + mockSeq * 1000).toISOString(),
            };
            mockCustomers.push(raw);
            return mockPopulateCustomer(raw);
        }),
        findByIdAndUpdate: jest.fn((id, updates) => {
            const idx = mockCustomers.findIndex((c) => c._id === id);
            if (idx === -1) {
                return {
                    populate: jest.fn(() => Promise.resolve(null)),
                    then: (resolve, reject) => Promise.resolve(null).then(resolve, reject),
                };
            }
            if (updates.status && !CUSTOMER_STATUSES.includes(updates.status)) {
                const err = new Error("Validation failed");
                err.name = "ValidationError";
                err.errors = { status: { message: "Invalid status", name: "ValidatorError" } };
                return {
                    populate: jest.fn(() => Promise.reject(err)),
                    then: (_resolve, reject) => Promise.reject(err).then(undefined, reject),
                };
            }
            mockCustomers[idx] = { ...mockCustomers[idx], ...updates };
            const doc = mockPopulateCustomer(mockCustomers[idx]);
            return {
                populate: jest.fn(() => Promise.resolve(doc)),
                then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
            };
        }),
        findByIdAndDelete: jest.fn(async (id) => {
            const idx = mockCustomers.findIndex((c) => c._id === id);
            if (idx === -1) return null;
            return mockCustomers.splice(idx, 1)[0];
        }),
        updateMany: jest.fn(async (filter, update) => {
            mockCustomers.forEach((c) => {
                if (mockMatchFilter(c, filter) && update.$set) {
                    Object.assign(c, update.$set);
                }
            });
        }),
    };
    return model;
});

jest.mock("../models/Deal", () => {
    const DEAL_STATUSES = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
    return {
        DEAL_STATUSES,
        find: jest.fn((filter = {}) =>
            mockMakeQuery(
                mockDeals.filter((d) => mockMatchFilter(d, filter)),
                mockPopulateDeal
            )
        ),
        countDocuments: jest.fn(async (filter = {}) =>
            mockDeals.filter((d) => mockMatchFilter(d, filter)).length
        ),
        aggregate: jest.fn(async () => [
            {
                _id: null,
                totalValue: mockDeals.reduce((sum, d) => sum + Number(d.value || 0), 0),
                wonValue: mockDeals
                    .filter((d) => d.status === "won")
                    .reduce((sum, d) => sum + Number(d.value || 0), 0),
                activeValue: mockDeals
                    .filter((d) => !["won", "lost"].includes(d.status))
                    .reduce((sum, d) => sum + Number(d.value || 0), 0),
            },
        ]),
        create: jest.fn(async (data) => {
            if (!data.title || data.value === undefined || Number(data.value) < 0 || !data.expectedCloseDate) {
                const err = new Error("Validation failed");
                err.name = "ValidationError";
                err.errors = {
                    ...(Number(data.value) < 0 ? { value: { message: "Deal value cannot be negative", name: "ValidatorError" } } : {}),
                    ...(!data.title ? { title: { message: "Deal title is required", name: "ValidatorError" } } : {}),
                };
                throw err;
            }
            const raw = {
                _id: mockOid("67200003"),
                title: data.title.trim(),
                value: Number(data.value),
                customer: data.customer,
                status: data.status || "new",
                expectedCloseDate: data.expectedCloseDate,
                createdAt: new Date().toISOString(),
            };
            mockDeals.push(raw);
            return mockPopulateDeal(raw);
        }),
        findByIdAndUpdate: jest.fn((id, updates) => {
            const idx = mockDeals.findIndex((d) => d._id === id);
            const doc = idx === -1 ? null : mockPopulateDeal((mockDeals[idx] = { ...mockDeals[idx], ...updates }));
            return {
                populate: jest.fn(() => Promise.resolve(doc)),
                then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
            };
        }),
        findByIdAndDelete: jest.fn(async (id) => {
            const idx = mockDeals.findIndex((d) => d._id === id);
            if (idx === -1) return null;
            return mockDeals.splice(idx, 1)[0];
        }),
        deleteMany: jest.fn(async (filter = {}) => {
            for (let i = mockDeals.length - 1; i >= 0; i--) {
                if (mockMatchFilter(mockDeals[i], filter)) mockDeals.splice(i, 1);
            }
        }),
    };
});

jest.mock("../models/Activity", () => {
    const ACTIVITY_TYPES = ["call", "email", "meeting", "note", "task"];
    return {
        ACTIVITY_TYPES,
        find: jest.fn((filter = {}) =>
            mockMakeQuery(
                mockActivities.filter((a) => mockMatchFilter(a, filter)),
                mockPopulateActivity
            )
        ),
        create: jest.fn(async (data) => {
            const raw = {
                _id: mockOid("67200004"),
                title: data.title.trim(),
                type: data.type || "note",
                description: data.description || "",
                customer: data.customer,
                activityDate: data.activityDate || new Date().toISOString(),
                createdAt: new Date().toISOString(),
            };
            mockActivities.push(raw);
            return mockPopulateActivity(raw);
        }),
        findByIdAndUpdate: jest.fn((id, updates) => {
            const idx = mockActivities.findIndex((a) => a._id === id);
            const doc = idx === -1 ? null : mockPopulateActivity((mockActivities[idx] = { ...mockActivities[idx], ...updates }));
            return {
                populate: jest.fn(() => Promise.resolve(doc)),
                then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
            };
        }),
        findByIdAndDelete: jest.fn(async (id) => {
            const idx = mockActivities.findIndex((a) => a._id === id);
            if (idx === -1) return null;
            return mockActivities.splice(idx, 1)[0];
        }),
        deleteMany: jest.fn(async (filter = {}) => {
            for (let i = mockActivities.length - 1; i >= 0; i--) {
                if (mockMatchFilter(mockActivities[i], filter)) mockActivities.splice(i, 1);
            }
        }),
    };
});

const app = require("../app");

describe("Day 4 Interactive REST CRM API", () => {
    let authHeader;
    let companyId;
    let customerId;
    let consoleErrorSpy;

    beforeEach(async () => {
        mockCompanies.length = 0;
        mockCustomers.length = 0;
        mockDeals.length = 0;
        mockActivities.length = 0;
        mockSeq = 1;
        jest.clearAllMocks();
        consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

        const token = jwt.sign({ id: "672000000000000000000099" }, process.env.JWT_SECRET, {
            expiresIn: "1h",
        });
        authHeader = `Bearer ${token}`;

        const compRes = await request(app)
            .post("/api/companies")
            .set("Authorization", authHeader)
            .send({ name: "Acme Cloud", industry: "SaaS", website: "https://acme.example.com" });
        companyId = compRes.body.data._id;

        const custRes = await request(app)
            .post("/api/customers")
            .set("Authorization", authHeader)
            .send({
                fullName: "John Carter",
                email: "john@acme.example.com",
                phone: "+1 555-010-2000",
                company: companyId,
                status: "active",
            });
        customerId = custRes.body.data._id;
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it("rejects unauthorized requests to all CRM routes with 401", async () => {
        const res1 = await request(app).get("/api/customers");
        const res2 = await request(app).get("/api/companies");
        const res3 = await request(app).get("/api/deals");
        const res4 = await request(app).get("/api/activities");
        const res5 = await request(app).get("/api/crm/stats");

        expect([res1.status, res2.status, res3.status, res4.status, res5.status]).toEqual([
            401, 401, 401, 401, 401,
        ]);
    });

    it("fetches, creates, updates, and deletes customer records cleanly", async () => {
        // Fetch
        const listRes = await request(app).get("/api/customers").set("Authorization", authHeader);
        expect(listRes.status).toBe(200);
        expect(listRes.body.data).toHaveLength(1);
        expect(listRes.body.data[0].company.name).toBe("Acme Cloud");

        // Create
        const createRes = await request(app)
            .post("/api/customers")
            .set("Authorization", authHeader)
            .send({
                fullName: "Maya Lin",
                email: "maya@acme.example.com",
                phone: "+1 555-010-3000",
                company: companyId,
                status: "lead",
            });
        expect(createRes.status).toBe(201);
        expect(createRes.body.data.customerId).toMatch(/^CUST-/);

        // Update
        const updateRes = await request(app)
            .put(`/api/customers/${createRes.body.data._id}`)
            .set("Authorization", authHeader)
            .send({ status: "active" });
        expect(updateRes.status).toBe(200);
        expect(updateRes.body.data.status).toBe("active");

        // Delete
        const delRes = await request(app)
            .delete(`/api/customers/${createRes.body.data._id}`)
            .set("Authorization", authHeader);
        expect(delRes.status).toBe(200);
        expect(mockCustomers).toHaveLength(1);
    });

    it("supports backend search, status filtering, and pagination metadata on /api/customers", async () => {
        await request(app).post("/api/customers").set("Authorization", authHeader).send({
            fullName: "Sara Khan",
            email: "sara@example.com",
            phone: "+1 555-111-2222",
            status: "lead",
        });
        await request(app).post("/api/customers").set("Authorization", authHeader).send({
            fullName: "Vikram Rao",
            email: "vikram@example.com",
            phone: "+1 555-333-4444",
            status: "active",
        });

        // Search
        const searchRes = await request(app)
            .get("/api/customers?search=sara")
            .set("Authorization", authHeader);
        expect(searchRes.status).toBe(200);
        expect(searchRes.body.data).toHaveLength(1);
        expect(searchRes.body.data[0].fullName).toBe("Sara Khan");

        // Filter
        const filterRes = await request(app)
            .get("/api/customers?status=lead")
            .set("Authorization", authHeader);
        expect(filterRes.status).toBe(200);
        expect(filterRes.body.data).toHaveLength(1);

        // Pagination
        const pageRes = await request(app)
            .get("/api/customers?page=2&limit=2&sortBy=fullName&order=asc")
            .set("Authorization", authHeader);
        expect(pageRes.status).toBe(200);
        expect(pageRes.body.data).toHaveLength(1);
        expect(pageRes.body.pagination).toEqual({
            currentPage: 2,
            totalPages: 2,
            totalRecords: 3,
            pageSize: 2,
        });
    });

    it("populates associated customers on /api/companies and clears references when company is deleted", async () => {
        const compRes = await request(app).get("/api/companies").set("Authorization", authHeader);
        expect(compRes.status).toBe(200);
        expect(compRes.body.data[0].customers).toHaveLength(1);
        expect(compRes.body.data[0].customers[0].email).toBe("john@acme.example.com");

        await request(app).delete(`/api/companies/${companyId}`).set("Authorization", authHeader);
        expect(mockCustomers[0].company).toBeNull();
    });

    it("creates and fetches deals & activities linked to customers and aggregates /api/crm/stats", async () => {
        const dealRes = await request(app)
            .post("/api/deals")
            .set("Authorization", authHeader)
            .send({
                title: "Annual Enterprise Plan",
                value: 25000,
                customer: customerId,
                status: "proposal",
                expectedCloseDate: "2027-01-31",
            });
        expect(dealRes.status).toBe(201);
        expect(dealRes.body.data.customer.fullName).toBe("John Carter");

        const actRes = await request(app)
            .post("/api/activities")
            .set("Authorization", authHeader)
            .send({
                title: "Discovery Call",
                type: "call",
                description: "Reviewed integration scope",
                customer: customerId,
            });
        expect(actRes.status).toBe(201);
        expect(actRes.body.data.customer.fullName).toBe("John Carter");

        const statsRes = await request(app).get("/api/crm/stats").set("Authorization", authHeader);
        expect(statsRes.status).toBe(200);
        expect(statsRes.body.data.totalCustomers).toBe(1);
        expect(statsRes.body.data.totalCompanies).toBe(1);
        expect(statsRes.body.data.activeDeals).toBe(1);
        expect(statsRes.body.data.totalDealValue).toBe(25000);
        expect(statsRes.body.data.recentActivities).toHaveLength(1);
    });

    it("rejects invalid inputs, bad ObjectIds, negative deal values, and returns 404 for missing records", async () => {
        const badCustomer = await request(app)
            .post("/api/customers")
            .set("Authorization", authHeader)
            .send({ fullName: "", email: "not-email", phone: "12" });
        expect(badCustomer.status).toBe(400);

        const badStatus = await request(app)
            .get("/api/customers?status=unknown_status")
            .set("Authorization", authHeader);
        expect(badStatus.status).toBe(400);

        const badDeal = await request(app)
            .post("/api/deals")
            .set("Authorization", authHeader)
            .send({ title: "Bad", value: -500, customer: customerId, expectedCloseDate: "2027-01-01" });
        expect(badDeal.status).toBe(400);

        const badOid = await request(app)
            .get("/api/customers/not-an-object-id")
            .set("Authorization", authHeader);
        expect(badOid.status).toBe(400);

        const missingCustomer = await request(app)
            .get("/api/customers/672099999999999999999999")
            .set("Authorization", authHeader);
        expect(missingCustomer.status).toBe(404);
    });
});
