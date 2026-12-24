import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    Search,
    Eye,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    Contact,
    RefreshCw,
    ArrowUpDown,
} from "lucide-react";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import CustomerModal from "../../components/crm/CustomerModal";
import { useToast } from "../../components/Toast";
import { useDebounce } from "../../hooks/useDebounce";
import {
    customerApi,
    companyApi,
    extractErrorMessage,
    extractFieldErrors,
    isRequestCanceled,
} from "../../services/api";

const formatDate = (value) => {
    if (!value) return "—";
    try {
        return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        }).format(new Date(value));
    } catch {
        return "—";
    }
};

const statusPill = (status) => {
    switch (status) {
        case "active":
            return "bg-emerald-50 text-emerald-700";
        case "lead":
            return "bg-sky-50 text-sky-700";
        case "prospect":
            return "bg-indigo-50 text-indigo-700";
        default:
            return "bg-amber-50 text-amber-700";
    }
};

export default function Customers() {
    const toast = useToast();

    const [customers, setCustomers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        pageSize: 10,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 250);
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("createdAt");
    const [order, setOrder] = useState("desc");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [deletingCustomer, setDeletingCustomer] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const queryParams = useMemo(
        () => ({
            page,
            limit,
            sortBy,
            order,
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        }),
        [page, limit, sortBy, order, debouncedSearch, statusFilter]
    );

    const fetchCustomers = useCallback(
        async (signal) => {
            setLoading(true);
            setError("");
            try {
                const { data } = await customerApi.getAll(queryParams, signal);
                setCustomers(Array.isArray(data?.data) ? data.data : []);
                if (data?.pagination) setPagination(data.pagination);
            } catch (err) {
                if (isRequestCanceled(err)) return;
                setError(extractErrorMessage(err, "Unable to fetch customers."));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [queryParams]
    );

    useEffect(() => {
        const controller = new AbortController();
        fetchCustomers(controller.signal);
        return () => controller.abort();
    }, [fetchCustomers]);

    useEffect(() => {
        const controller = new AbortController();
        companyApi
            .getAll({ limit: 100, sortBy: "name", order: "asc" }, controller.signal)
            .then(({ data }) => {
                setCompanies(Array.isArray(data?.data) ? data.data : []);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);

    const handleSort = (field) => {
        if (sortBy === field) {
            setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(field);
            setOrder("asc");
        }
        setPage(1);
    };

    const handleSubmit = async (payload) => {
        try {
            if (modalMode === "edit" && editingCustomer) {
                const { data } = await customerApi.update(editingCustomer._id, payload);
                toast.success(data?.message || "Customer updated successfully.");
            } else {
                const { data } = await customerApi.create(payload);
                toast.success(data?.message || "Customer created successfully.");
            }
            setModalOpen(false);
            await fetchCustomers();
            return {};
        } catch (err) {
            const fieldErrors = extractFieldErrors(err);
            const message = extractErrorMessage(err, "Failed to save customer.");
            toast.error(message);
            if (err?.response?.status === 409 && !fieldErrors.email) {
                return { errors: { email: message } };
            }
            return { errors: fieldErrors };
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingCustomer) return;
        setDeleteLoading(true);
        try {
            const { data } = await customerApi.remove(deletingCustomer._id);
            toast.success(data?.message || "Customer deleted successfully.");
            setDeletingCustomer(null);
            if (customers.length === 1 && page > 1) {
                setPage(page - 1);
            } else {
                await fetchCustomers();
            }
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete customer."));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Layout
            title="Customers"
            subtitle="Server-paginated CRM customer directory with search, filters, and sorting"
            actions={
                <button
                    type="button"
                    onClick={() => {
                        setModalMode("create");
                        setEditingCustomer(null);
                        setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    <span>Add Customer</span>
                </button>
            }
        >
            {/* Toolbar */}
            <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search name, email, phone, ID..."
                            aria-label="Search customers"
                            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter customers by status"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value="all">All Statuses</option>
                        <option value="lead">Lead</option>
                        <option value="prospect">Prospect</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>

                <div className="flex items-center gap-3 text-sm text-slate-500">
                    <span>
                        Total: <strong className="font-semibold text-slate-800">{pagination.totalRecords}</strong>
                    </span>
                    <button
                        type="button"
                        onClick={() => fetchCustomers()}
                        disabled={loading}
                        aria-label="Refresh customers"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {error && (
                <div
                    role="alert"
                    className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchCustomers()}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {loading ? (
                    <div role="status" className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                        <p className="mt-3 text-sm font-medium">Loading customers...</p>
                    </div>
                ) : customers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <Contact className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 text-base font-semibold text-slate-900">
                            {search || statusFilter !== "all" ? "No matching customers" : "No customers yet"}
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-slate-500">
                            {search || statusFilter !== "all"
                                ? "Try adjusting your search or status filter."
                                : "Add your first customer to start tracking companies, deals, and activities."}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    <tr>
                                        <th className="px-6 py-3.5">
                                            <button type="button" onClick={() => handleSort("customerId")} className="inline-flex items-center gap-1 hover:text-slate-900">
                                                ID <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-6 py-3.5">
                                            <button type="button" onClick={() => handleSort("fullName")} className="inline-flex items-center gap-1 hover:text-slate-900">
                                                Customer <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-6 py-3.5">Phone</th>
                                        <th className="px-6 py-3.5">Company</th>
                                        <th className="px-6 py-3.5">
                                            <button type="button" onClick={() => handleSort("status")} className="inline-flex items-center gap-1 hover:text-slate-900">
                                                Status <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-6 py-3.5">
                                            <button type="button" onClick={() => handleSort("createdAt")} className="inline-flex items-center gap-1 hover:text-slate-900">
                                                Created <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-6 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {customers.map((cust) => (
                                        <tr key={cust._id} className="hover:bg-slate-50/80">
                                            <td className="px-6 py-4 font-mono text-xs text-slate-500">
                                                {cust.customerId || "—"}
                                            </td>
                                            <td className="px-6 py-4">
                                                <Link
                                                    to={`/customers/${cust._id}`}
                                                    className="font-medium text-indigo-700 hover:underline"
                                                >
                                                    {cust.fullName}
                                                </Link>
                                                <p className="text-xs text-slate-500">{cust.email}</p>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{cust.phone}</td>
                                            <td className="px-6 py-4 text-slate-600">
                                                {cust.company?.name || (
                                                    <span className="text-xs text-slate-400">Unassigned</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusPill(cust.status)}`}>
                                                    {cust.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {formatDate(cust.createdAt)}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <Link
                                                        to={`/customers/${cust._id}`}
                                                        aria-label={`View ${cust.fullName}`}
                                                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setModalMode("edit");
                                                            setEditingCustomer(cust);
                                                            setModalOpen(true);
                                                        }}
                                                        aria-label={`Edit ${cust.fullName}`}
                                                        className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeletingCustomer(cust)}
                                                        aria-label={`Delete ${cust.fullName}`}
                                                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            pagination={pagination}
                            loading={loading}
                            onPageChange={setPage}
                            onPageSizeChange={(size) => {
                                setLimit(size);
                                setPage(1);
                            }}
                        />
                    </>
                )}
            </div>

            <CustomerModal
                isOpen={modalOpen}
                mode={modalMode}
                initialCustomer={editingCustomer}
                companies={companies}
                onClose={() => setModalOpen(false)}
                onSubmit={handleSubmit}
            />

            <ConfirmDialog
                isOpen={Boolean(deletingCustomer)}
                title="Delete Customer"
                description={`Delete ${deletingCustomer?.fullName || "this customer"} along with their associated deals and activities? This action cannot be undone.`}
                confirmLabel="Delete Customer"
                loading={deleteLoading}
                onCancel={() => setDeletingCustomer(null)}
                onConfirm={handleConfirmDelete}
            />
        </Layout>
    );
}
