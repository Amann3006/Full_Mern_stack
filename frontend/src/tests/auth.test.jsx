import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import api from "../services/api";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { UserProvider } from "../context/UserContext";
import { ToastProvider } from "../components/Toast";
import ProtectedRoute from "../routes/ProtectedRoute";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import Unauthorized from "../pages/Unauthorized";

vi.mock("../services/api", async () => {
    const actual = await vi.importActual("../services/api");
    return {
        ...actual,
        default: {
            get: vi.fn(),
            post: vi.fn(),
            put: vi.fn(),
            delete: vi.fn(),
            interceptors: {
                response: { use: vi.fn() },
            },
        },
    };
});

function AuthProbe() {
    const { user, isAuthenticated, login, logout } = useAuth();
    return (
        <div>
            <p data-testid="auth-status">{isAuthenticated ? "authenticated" : "guest"}</p>
            <p data-testid="auth-email">{user?.email || "none"}</p>
            <button
                type="button"
                onClick={() => login({ email: "aarav@example.com", password: "Password123" })}
            >
                Do Login
            </button>
            <button type="button" onClick={() => logout()}>
                Do Logout
            </button>
        </div>
    );
}

const renderWithProviders = (ui, { initialEntries = ["/"] } = {}) => {
    return render(
        <MemoryRouter initialEntries={initialEntries}>
            <ToastProvider>
                <AuthProvider>
                    <UserProvider>{ui}</UserProvider>
                </AuthProvider>
            </ToastProvider>
        </MemoryRouter>
    );
};

describe("Frontend Authentication & Route Protection", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        api.get.mockRejectedValue({ response: { status: 401 } });
    });

    it("renders the login form with email, password, submit button, and signup link", async () => {
        renderWithProviders(<Login />, { initialEntries: ["/login"] });

        expect(await screen.findByRole("heading", { name: /sign in to your account/i })).toBeInTheDocument();
        expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /create one/i })).toHaveAttribute("href", "/signup");
        await waitFor(() => expect(api.get).toHaveBeenCalledWith("/auth/me"));
    });

    it("validates signup fields for required inputs, email format, password length, and confirmation match", async () => {
        const user = userEvent.setup();
        renderWithProviders(<Signup />, { initialEntries: ["/signup"] });

        await user.click(screen.getByRole("button", { name: /create account/i }));

        expect(await screen.findByText(/^full name is required$/i)).toBeInTheDocument();
        expect(screen.getByText(/^email is required$/i)).toBeInTheDocument();
        expect(screen.getByText(/^password is required$/i)).toBeInTheDocument();
        expect(screen.getByText(/^confirm password is required$/i)).toBeInTheDocument();

        await user.type(screen.getByLabelText(/full name/i), "Aarav Sharma");
        await user.type(screen.getByLabelText(/email address/i), "invalid-email");
        await user.type(screen.getByLabelText(/^password$/i), "123");
        await user.type(screen.getByLabelText(/^confirm password$/i), "456");
        await user.click(screen.getByRole("button", { name: /create account/i }));

        expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();
        expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
        expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
    });

    it("displays an error alert when login fails with invalid credentials", async () => {
        const user = userEvent.setup();
        api.post.mockRejectedValueOnce({
            response: {
                status: 401,
                data: { success: false, message: "Invalid email or password" },
            },
        });

        renderWithProviders(<Login />, { initialEntries: ["/login"] });

        await user.type(screen.getByLabelText(/email address/i), "wrong@example.com");
        await user.type(screen.getByLabelText(/^password$/i), "WrongPass1");
        await user.click(screen.getByRole("button", { name: /sign in/i }));

        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent(/invalid email or password/i);
    });

    it("updates AuthContext state after successful login and clears it on logout", async () => {
        const user = userEvent.setup();
        api.post.mockImplementation((url) => {
            if (url === "/auth/login") {
                return Promise.resolve({
                    data: {
                        success: true,
                        user: {
                            _id: "u1",
                            fullName: "Aarav Sharma",
                            email: "aarav@example.com",
                            role: "user",
                        },
                    },
                });
            }
            if (url === "/auth/logout") {
                return Promise.resolve({ data: { success: true } });
            }
            return Promise.reject(new Error("Unexpected endpoint"));
        });

        renderWithProviders(<AuthProbe />);

        await waitFor(() => {
            expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
        });

        await user.click(screen.getByRole("button", { name: /do login/i }));
        await waitFor(() => {
            expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated");
            expect(screen.getByTestId("auth-email")).toHaveTextContent("aarav@example.com");
        });

        await user.click(screen.getByRole("button", { name: /do logout/i }));
        await waitFor(() => {
            expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
            expect(screen.getByTestId("auth-email")).toHaveTextContent("none");
        });
    });

    it("redirects unauthenticated users from protected routes to the login page", async () => {
        renderWithProviders(
            <Routes>
                <Route path="/login" element={<div>Login Screen Target</div>} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <div>Secret Dashboard Content</div>
                        </ProtectedRoute>
                    }
                />
            </Routes>,
            { initialEntries: ["/dashboard"] }
        );

        await waitFor(() => {
            expect(screen.getByText("Login Screen Target")).toBeInTheDocument();
        });
        expect(screen.queryByText("Secret Dashboard Content")).not.toBeInTheDocument();
    });

    it("renders the Unauthorized screen with a link back to login", async () => {
        renderWithProviders(<Unauthorized />, { initialEntries: ["/unauthorized"] });

        expect(screen.getByRole("heading", { name: /unauthorized access/i })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /return to login/i })).toHaveAttribute(
            "href",
            "/login"
        );
        await waitFor(() => expect(api.get).toHaveBeenCalledWith("/auth/me"));
    });
});
