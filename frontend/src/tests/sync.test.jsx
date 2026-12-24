import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import api, { userApi } from "../services/api";
import { AuthProvider } from "../context/AuthContext";
import { UserProvider } from "../context/UserContext";
import { ToastProvider } from "../components/Toast";
import Dashboard from "../pages/Dashboard";
import Users from "../pages/Users";
import UserDetails from "../pages/UserDetails";

vi.mock("../services/api", async () => {
    const actual = await vi.importActual("../services/api");
    return {
        ...actual,
        default: {
            get: vi.fn(),
            post: vi.fn(),
            put: vi.fn(),
            patch: vi.fn(),
            delete: vi.fn(),
            interceptors: { response: { use: vi.fn() } },
        },
        userApi: {
            getAll: vi.fn(),
            getStats: vi.fn(),
            getById: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            patch: vi.fn(),
            remove: vi.fn(),
        },
    };
});

const SAMPLE_USERS = [
    {
        _id: "u1",
        firstName: "Aarav",
        lastName: "Sharma",
        fullName: "Aarav Sharma",
        email: "aarav@example.com",
        age: 29,
        role: "admin",
        isActive: true,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
    },
    {
        _id: "u2",
        firstName: "Meera",
        lastName: "Patel",
        fullName: "Meera Patel",
        email: "meera@example.com",
        age: 24,
        role: "user",
        isActive: false,
        createdAt: "2026-12-21T10:00:00.000Z",
        updatedAt: "2026-12-21T10:00:00.000Z",
    },
];

const renderApp = (ui, { initialEntries = ["/"] } = {}) => {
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

describe("Day 3 Context State, Hooks & API Synchronization", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        api.get.mockResolvedValue({
            data: { success: true, user: SAMPLE_USERS[0] },
        });
    });

    it("shows loading indicator while fetching dashboard stats and then displays API data", async () => {
        let resolveStats;
        userApi.getStats.mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveStats = resolve;
                })
        );

        renderApp(<Dashboard />, { initialEntries: ["/dashboard"] });

        expect(await screen.findByText(/loading dashboard data/i)).toBeInTheDocument();
        expect(userApi.getStats).toHaveBeenCalledTimes(1);

        resolveStats({
            data: {
                success: true,
                data: {
                    totalUsers: 2,
                    activeUsers: 1,
                    inactiveUsers: 1,
                    adminUsers: 1,
                    recentUsers: SAMPLE_USERS,
                },
            },
        });

        expect(await screen.findByText("Aarav Sharma")).toBeInTheDocument();
        expect(screen.getByText("Meera Patel")).toBeInTheDocument();
        expect(screen.getByText("50% of total")).toBeInTheDocument();
    });

    it("displays an error alert with retry when the stats API fails", async () => {
        userApi.getStats.mockRejectedValueOnce({
            response: { status: 500, data: { message: "Internal server error" } },
        });

        renderApp(<Dashboard />, { initialEntries: ["/dashboard"] });

        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent(/internal server error/i);
        expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
    });

    it("fetches users on mount via useEffect and renders returned records", async () => {
        userApi.getAll.mockResolvedValueOnce({
            data: { success: true, count: 2, data: SAMPLE_USERS },
        });

        renderApp(<Users />, { initialEntries: ["/users"] });

        const table = await screen.findByRole("table");
        expect(within(table).getByText("Meera Patel")).toBeInTheDocument();
        expect(within(table).getByText("aarav@example.com")).toBeInTheDocument();
        expect(userApi.getAll).toHaveBeenCalledTimes(1);
    });

    it("validates Add User form fields before calling the API", async () => {
        const user = userEvent.setup();
        userApi.getAll.mockResolvedValueOnce({
            data: { success: true, count: 0, data: [] },
        });

        renderApp(<Users />, { initialEntries: ["/users"] });
        await waitFor(() => expect(userApi.getAll).toHaveBeenCalledTimes(1));

        await user.click(screen.getAllByRole("button", { name: /add user/i })[0]);
        await user.click(screen.getByRole("button", { name: /create user/i }));

        expect(await screen.findByText(/first name is required/i)).toBeInTheDocument();
        expect(screen.getByText(/last name is required/i)).toBeInTheDocument();
        expect(screen.getByText(/email is required/i)).toBeInTheDocument();
        expect(screen.getByText(/age is required/i)).toBeInTheDocument();
        expect(userApi.create).not.toHaveBeenCalled();
    });

    it("submits Add User form and immediately updates the UI list on success", async () => {
        const user = userEvent.setup();
        userApi.getAll.mockResolvedValueOnce({
            data: { success: true, count: 1, data: [SAMPLE_USERS[0]] },
        });
        userApi.create.mockResolvedValueOnce({
            data: {
                success: true,
                message: "User created successfully",
                data: {
                    _id: "u3",
                    firstName: "Rohan",
                    lastName: "Verma",
                    fullName: "Rohan Verma",
                    email: "rohan@example.com",
                    age: 30,
                    role: "user",
                    isActive: true,
                    createdAt: "2026-12-22T10:00:00.000Z",
                },
            },
        });

        renderApp(<Users />, { initialEntries: ["/users"] });
        const table = await screen.findByRole("table");
        expect(within(table).getByText("Aarav Sharma")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /add user/i }));
        await user.type(screen.getByLabelText(/first name/i), "Rohan");
        await user.type(screen.getByLabelText(/last name/i), "Verma");
        await user.type(screen.getByLabelText(/email address/i), "rohan@example.com");
        await user.type(screen.getByLabelText(/^age$/i), "30");
        await user.click(screen.getByRole("button", { name: /create user/i }));

        expect(await within(table).findByText("Rohan Verma")).toBeInTheDocument();
        expect(userApi.create).toHaveBeenCalledWith({
            firstName: "Rohan",
            lastName: "Verma",
            email: "rohan@example.com",
            age: 30,
            role: "user",
            isActive: true,
        });
    });

    it("displays server error message when form submission fails", async () => {
        const user = userEvent.setup();
        userApi.getAll.mockResolvedValueOnce({
            data: { success: true, count: 1, data: [SAMPLE_USERS[0]] },
        });
        userApi.create.mockRejectedValueOnce({
            response: {
                status: 409,
                data: { success: false, message: "Duplicate value: email already exists" },
            },
        });

        renderApp(<Users />, { initialEntries: ["/users"] });
        const table = await screen.findByRole("table");
        expect(within(table).getByText("Aarav Sharma")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /add user/i }));
        await user.type(screen.getByLabelText(/first name/i), "Dup");
        await user.type(screen.getByLabelText(/last name/i), "User");
        await user.type(screen.getByLabelText(/email address/i), "aarav@example.com");
        await user.type(screen.getByLabelText(/^age$/i), "25");
        await user.click(screen.getByRole("button", { name: /create user/i }));

        const matches = await screen.findAllByText(/email already exists/i);
        expect(matches.length).toBeGreaterThanOrEqual(1);
    });

    it("deletes a user after confirmation and removes them from the UI list", async () => {
        const user = userEvent.setup();
        userApi.getAll.mockResolvedValueOnce({
            data: { success: true, count: 2, data: SAMPLE_USERS },
        });
        userApi.remove.mockResolvedValueOnce({
            data: { success: true, message: "User deleted successfully" },
        });

        renderApp(<Users />, { initialEntries: ["/users"] });
        expect(await screen.findByText("Meera Patel")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /delete meera patel/i }));
        const dialog = await screen.findByRole("dialog");
        await user.click(within(dialog).getByRole("button", { name: /delete user/i }));

        await waitFor(() => {
            expect(screen.queryByText("Meera Patel")).not.toBeInTheDocument();
        });
        expect(userApi.remove).toHaveBeenCalledWith("u2");
    });

    it("handles missing user (404) cleanly in UserDetails page", async () => {
        userApi.getById.mockRejectedValueOnce({
            response: { status: 404, data: { message: "User not found" } },
        });

        renderApp(
            <Routes>
                <Route path="/users/:id" element={<UserDetails />} />
            </Routes>,
            { initialEntries: ["/users/nonexistent-id"] }
        );

        expect(await screen.findByRole("heading", { name: /user not found/i })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /return to user list/i })).toHaveAttribute(
            "href",
            "/users"
        );
    });
});
