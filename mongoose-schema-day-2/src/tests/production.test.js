process.env.JWT_SECRET = "test-jwt-secret-key-for-prod-tests-123456";
process.env.NODE_ENV = "test";

const request = require("supertest");
const app = require("../app");

describe("Day 4 Production Readiness & Hardening", () => {
    const originalEnv = { ...process.env };
    let consoleErrorSpy;

    beforeEach(() => {
        consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        process.env = { ...originalEnv };
        consoleErrorSpy.mockRestore();
    });

    it("exposes GET /api/health with status, uptime, environment, and database metadata", async () => {
        const res = await request(app).get("/api/health");

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.status).toBe("ok");
        expect(typeof res.body.uptimeSeconds).toBe("number");
        expect(res.body.database).toEqual(
            expect.objectContaining({
                status: expect.any(String),
                readyState: expect.any(Number),
            })
        );
    });

    it("applies secure Helmet HTTP headers and removes x-powered-by", async () => {
        const res = await request(app).get("/api/health");

        expect(res.headers["x-powered-by"]).toBeUndefined();
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-frame-options"]).toBeDefined();
    });

    it("allows configured FRONTEND_URL origin and rejects disallowed origins with 403", async () => {
        process.env.NODE_ENV = "production";
        process.env.FRONTEND_URL = "https://userhub.example.vercel.app";

        const allowedRes = await request(app)
            .get("/")
            .set("Origin", "https://userhub.example.vercel.app");
        expect(allowedRes.status).toBe(200);
        expect(allowedRes.headers["access-control-allow-origin"]).toBe(
            "https://userhub.example.vercel.app"
        );
        expect(allowedRes.headers["access-control-allow-credentials"]).toBe("true");

        const healthDisconnected = await request(app).get("/api/health");
        expect(healthDisconnected.status).toBe(503);
        expect(healthDisconnected.body.status).toBe("degraded");

        const blockedRes = await request(app)
            .get("/")
            .set("Origin", "https://malicious-site.example.com");
        expect(blockedRes.status).toBe(403);
        expect(blockedRes.body.success).toBe(false);
        expect(blockedRes.body.message).toMatch(/CORS/i);
    });

    it("excludes localhost defaults from CORS allowed origins when NODE_ENV=production", () => {
        process.env.NODE_ENV = "production";
        process.env.FRONTEND_URL = "https://prod.example.com";
        delete process.env.CLIENT_URL;

        const origins = app.buildAllowedOrigins();
        expect(origins).toEqual(["https://prod.example.com"]);
        expect(origins).not.toContain("http://localhost:5173");
    });

    it("returns 404 for unknown routes and 400 for malformed JSON payloads", async () => {
        const notFound = await request(app).get("/api/does-not-exist");
        expect(notFound.status).toBe(404);
        expect(notFound.body.success).toBe(false);

        const badJson = await request(app)
            .post("/api/auth/login")
            .set("Content-Type", "application/json")
            .send("{bad-json");
        expect(badJson.status).toBe(400);
        expect(badJson.body.message).toMatch(/invalid json/i);
    });
});
