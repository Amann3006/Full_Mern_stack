import { describe, it, expect, vi, afterEach } from "vitest";
import api, { normalizeApiError, extractErrorMessage, isRequestCanceled } from "../services/api";
import { AppRoutes } from "../App";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastProvider } from "../components/Toast";
import { AuthProvider } from "../context/AuthContext";
import { UserProvider } from "../context/UserContext";

describe("Day 4 Frontend Production Config & Code Splitting", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });
    it("configures centralized Axios instance with credentials, timeout, and JSON headers", () => {
        expect(api.defaults.withCredentials).toBe(true);
        expect(api.defaults.timeout).toBe(15000);
        expect(api.defaults.headers["Content-Type"]).toBe("application/json");
        expect(api.defaults.headers["Accept"]).toBe("application/json");
        expect(typeof api.defaults.baseURL).toBe("string");
    });

    it("normalizes timeout, network, and server errors cleanly for production UI", () => {
        expect(extractErrorMessage({ code: "ECONNABORTED" })).toMatch(/timed out/i);
        expect(normalizeApiError({ request: {} })).toEqual(
            expect.objectContaining({
                status: null,
                isNetworkError: true,
            })
        );
        expect(isRequestCanceled({ code: "ERR_CANCELED" })).toBe(true);
    });

    it("lazy-loads the Login route cleanly inside Suspense without runtime errors", async () => {
        vi.spyOn(api, "get").mockRejectedValueOnce({ response: { status: 401 } });
        render(
            <MemoryRouter initialEntries={["/login"]}>
                <ToastProvider>
                    <AuthProvider>
                        <UserProvider>
                            <AppRoutes />
                        </UserProvider>
                    </AuthProvider>
                </ToastProvider>
            </MemoryRouter>
        );

        expect(
            await screen.findByRole("heading", { name: /sign in to your account/i })
        ).toBeInTheDocument();
    });
});
