import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import api, { crmApi, customerApi, companyApi } from "../services/api";
import { AuthProvider } from "../context/AuthContext";
import { UserProvider } from "../context/UserContext";
import { ToastProvider } from "../components/Toast";
import CrmDashboard from "../pages/crm/CrmDashboard";
import Customers from "../pages/crm/Customers";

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
        crmApi: { getStats: vi.fn() },
        companyApi: { getAll: vi.fn() },
        customerApi: {
            getAll: vi.fn(),
            getById: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            patch: vi.fn(),
            remove: vi.fn(),
        },
    };
});

const SAMPLE_COMPANIES = [
    { _id: "co1", name: "Acme Cloud", industry: "SaaS" },
];

const SAMPLE_CUSTOMERS = [
    {
        _id: "cu1",
        customerId: "CUST-1001",
        fullName: "John Carter",
        email: "john@acme.com",
        phone: "+1 555-010-2000",
        company: { _id: "co1", name: "Acme Cloud", industry: "SaaS" },
        status: "active",
        createdAt: "2026-12-20T10:00:00.000Z",
    },
    {
        _id: "cu2",
        customerId: "CUST-1002",
        fullName: "Maya Lin",
        email: "maya@acme.com",
        phone: "+1 555-010-3000",
        company: null,
        status: "lead",
        createdAt: "2026-12-21T10:00:00.000Z",
    },
];

const renderCrm = (ui, route = "/customers") =>
    render(
        <MemoryRouter initialEntries={[route]}>
            <ToastProvider>
                <AuthProvider>
                    <UserProvider>{ui}</UserProvider>
                </AuthProvider>
            </ToastProvider>
        </MemoryRouter>
    );

describe("Day 4 Interactive REST CRM Frontend", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        api.get.mockResolvedValue({
            data: { success: true, user: { _id: "u1", fullName: "Admin User", email: "admin@test.com" } },
        });
        companyApi.getAll.mockResolvedValue({
            data: { success: true, data: SAMPLE_COMPANIES, pagination: { currentPage: 1, totalPages: 1, totalRecords: 1, pageSize: 100 } },
        });
    });

    it("renders CRM Dashboard with live metrics, recent deals, and recent activities", async () => {
        crmApi.getStats.mockResolvedValueOnce({
            data: {
                success: true,
                data: {
                    totalCustomers: 12,
                    totalCompanies: 4,
                    activeDeals: 5,
                    totalDealValue: 75000,
                    wonDealValue: 25000,
                    activeDealValue: 50000,
                    recentDeals: [
                        {
                            _id: "d1",
                            title: "Enterprise Expansion",
                            value: 50000,
                            status: "proposal",
                            expectedCloseDate: "2027-02-01",
                            customer: { _id: "cu1", fullName: "John Carter" },
                        },
                    ],
                    recentActivities: [
                        {
                            _id: "a1",
                            title: "Kickoff Call",
                            type: "call",
                            activityDate: "2026-12-22",
                            customer: { _id: "cu1", fullName: "John Carter" },
                        },
                    ],
                },
            },
        });

        renderCrm(<CrmDashboard />, "/crm");

        expect(await screen.findByText("Enterprise Expansion")).toBeInTheDocument();
        expect(screen.getByText("Kickoff Call")).toBeInTheDocument();
        expect(screen.getByText("$75,000")).toBeInTheDocument();
        expect(screen.getByText("12")).toBeInTheDocument();
    });

    it("shows loading state while fetching customers and then renders API data", async () => {
        let resolveList;
        customerApi.getAll.mockImplementationOnce(
            () => new Promise((resolve) => { resolveList = resolve; })
        );

        renderCrm(<Customers />);
        expect(await screen.findByText(/loading customers/i)).toBeInTheDocument();

        resolveList({
            data: {
                success: true,
                data: SAMPLE_CUSTOMERS,
                pagination: { currentPage: 1, totalPages: 1, totalRecords: 2, pageSize: 10 },
            },
        });

        const table = await screen.findByRole("table");
        expect(within(table).getByText("John Carter")).toBeInTheDocument();
        expect(within(table).getByText("Maya Lin")).toBeInTheDocument();
    });

    it("sends debounced search query, status filter, and pagination parameters to the backend", async () => {
        const user = userEvent.setup();
        customerApi.getAll.mockResolvedValue({
            data: {
                success: true,
                data: SAMPLE_CUSTOMERS,
                pagination: { currentPage: 1, totalPages: 2, totalRecords: 12, pageSize: 10 },
            },
        });

        renderCrm(<Customers />);
        await screen.findByRole("table");

        // Status filter
        await user.selectOptions(screen.getByLabelText(/filter customers by status/i), "lead");
        await waitFor(() => {
            expect(customerApi.getAll).toHaveBeenLastCalledWith(
                expect.objectContaining({ status: "lead", page: 1 }),
                expect.any(AbortSignal)
            );
        });

        // Search
        await user.type(screen.getByLabelText(/search customers/i), "john");
        await waitFor(
            () => {
                expect(customerApi.getAll).toHaveBeenLastCalledWith(
                    expect.objectContaining({ search: "john", status: "lead", page: 1 }),
                    expect.any(AbortSignal)
                );
            },
            { timeout: 1500 }
        );

        // Pagination
        await user.click(screen.getByRole("button", { name: /next page/i }));
        await waitFor(() => {
            expect(customerApi.getAll).toHaveBeenLastCalledWith(
                expect.objectContaining({ page: 2 }),
                expect.any(AbortSignal)
            );
        });
    });

    it("adds, edits, and deletes a customer and refreshes the UI list", async () => {
        const user = userEvent.setup();
        const added = {
            _id: "cu3",
            customerId: "CUST-1003",
            fullName: "Neha Kapoor",
            email: "neha@acme.com",
            phone: "+1 555-999-8888",
            company: { _id: "co1", name: "Acme Cloud" },
            status: "active",
            createdAt: "2026-12-23T10:00:00.000Z",
        };

        customerApi.getAll
            .mockResolvedValueOnce({
                data: { success: true, data: [SAMPLE_CUSTOMERS[0]], pagination: { currentPage: 1, totalPages: 1, totalRecords: 1, pageSize: 10 } },
            })
            .mockResolvedValueOnce({
                data: { success: true, data: [added, SAMPLE_CUSTOMERS[0]], pagination: { currentPage: 1, totalPages: 1, totalRecords: 2, pageSize: 10 } },
            })
            .mockResolvedValueOnce({
                data: { success: true, data: [{ ...added, fullName: "Neha Kapoor Updated" }, SAMPLE_CUSTOMERS[0]], pagination: { currentPage: 1, totalPages: 1, totalRecords: 2, pageSize: 10 } },
            })
            .mockResolvedValueOnce({
                data: { success: true, data: [SAMPLE_CUSTOMERS[0]], pagination: { currentPage: 1, totalPages: 1, totalRecords: 1, pageSize: 10 } },
            });

        customerApi.create.mockResolvedValueOnce({ data: { success: true, message: "Customer created successfully", data: added } });
        customerApi.update.mockResolvedValueOnce({ data: { success: true, message: "Customer updated successfully", data: { ...added, fullName: "Neha Kapoor Updated" } } });
        customerApi.remove.mockResolvedValueOnce({ data: { success: true, message: "Customer deleted successfully" } });

        renderCrm(<Customers />);
        await screen.findByText("John Carter");

        // Add
        await user.click(screen.getByRole("button", { name: /add customer/i }));
        await user.type(screen.getByLabelText(/full name/i), "Neha Kapoor");
        await user.type(screen.getByLabelText(/email address/i), "neha@acme.com");
        await user.type(screen.getByLabelText(/phone number/i), "+1 555-999-8888");
        await user.click(screen.getByRole("button", { name: /create customer/i }));
        expect(await screen.findByText("Neha Kapoor")).toBeInTheDocument();

        // Edit
        await user.click(screen.getByRole("button", { name: /edit neha kapoor/i }));
        const nameInput = screen.getByLabelText(/full name/i);
        await user.clear(nameInput);
        await user.type(nameInput, "Neha Kapoor Updated");
        await user.click(screen.getByRole("button", { name: /save changes/i }));
        expect(await screen.findByText("Neha Kapoor Updated")).toBeInTheDocument();

        // Delete
        await user.click(screen.getByRole("button", { name: /delete neha kapoor updated/i }));
        const dialog = await screen.findByRole("dialog");
        await user.click(within(dialog).getByRole("button", { name: /delete customer/i }));
        await waitFor(() => {
            expect(screen.queryByText("Neha Kapoor Updated")).not.toBeInTheDocument();
        });
    });

    it("displays API error alert with Retry button when fetching customers fails", async () => {
        customerApi.getAll.mockRejectedValueOnce({
            response: { status: 500, data: { message: "Database temporarily unavailable" } },
        });

        renderCrm(<Customers />);
        const alert = await screen.findByRole("alert");
        expect(alert).toHaveTextContent(/database temporarily unavailable/i);
        expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
    });
});
