import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    Briefcase,
    RefreshCw,
} from "lucide-react";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import DealModal from "../../components/crm/DealModal";
import { useToast } from "../../components/Toast";
import { useDebounce } from "../../hooks/useDebounce";
import {
    dealApi,
    customerApi,
    extractErrorMessage,
    extractFieldErrors,
    isRequestCanceled,
} from "../../services/api";

const currency = (value = 0) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);

const formatDate = (value) => {
    if (!value) return "—";
    try {
        return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
    } catch {
        return "—";
    }
};

const DEAL_STATUSES = ["new", "qualified", "proposal", "negotiation", "won", "lost"];

export default function Deals() {
    const toast = useToast();

    const [deals, setDeals] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalRecords: 0, pageSize: 10 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 250);
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [editingDeal, setEditingDeal] = useState(null);
    const [deletingDeal, setDeletingDeal] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const queryParams = useMemo(
        () => ({
            page,
            limit,
            sortBy: "createdAt",
            order: "desc",
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        }),
        [page, limit, debouncedSearch, statusFilter]
    );

    const fetchDeals = useCallback(
        async (signal) => {
            setLoading(true);
            setError("");
            try {
                const { data } = await dealApi.getAll(queryParams, signal);
                setDeals(Array.isArray(data?.data) ? data.data : []);
                if (data?.pagination) setPagination(data.pagination);
            } catch (err) {
                if (isRequestCanceled(err)) return;
                setError(extractErrorMessage(err, "Unable to fetch deals."));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [queryParams]
    );

    useEffect(() => {
        const controller = new AbortController();
        fetchDeals(controller.signal);
        return () => controller.abort();
    }, [fetchDeals]);

    useEffect(() => {
        const controller = new AbortController();
        customerApi
            .getAll({ limit: 100, sortBy: "fullName", order: "asc" }, controller.signal)
            .then(({ data }) => {
                setCustomers(Array.isArray(data?.data) ? data.data : []);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);

    const handleSubmit = async (payload) => {
        try {
            if (modalMode === "edit" && editingDeal) {
                const { data } = await dealApi.update(editingDeal._id, payload);
                toast.success(data?.message || "Deal updated successfully.");
            } else {
                const { data } = await dealApi.create(payload);
                toast.success(data?.message || "Deal created successfully.");
            }
            setModalOpen(false);
            await fetchDeals();
            return {};
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to save deal."));
            return { errors: extractFieldErrors(err) };
        }
    };

    const handleInlineStatus = async (dealId, status) => {
        try {
            const { data } = await dealApi.patch(dealId, { status });
            setDeals((prev) => prev.map((d) => (d._id === dealId ? data.data : d)));
            toast.success(`Deal moved to ${status}.`);
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to update deal status."));
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingDeal) return;
        setDeleteLoading(true);
        try {
            await dealApi.remove(deletingDeal._id);
            toast.success("Deal deleted.");
            setDeletingDeal(null);
            await fetchDeals();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete deal."));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Layout
            title="Deals"
            subtitle="Track sales opportunities, values, and pipeline statuses"
            actions={
                <button
                    type="button"
                    onClick={() => {
                        setModalMode("create");
                        setEditingDeal(null);
                        setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    Add Deal
                </button>
            }
        >
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                            placeholder="Search deal title..."
                            aria-label="Search deals"
                            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter deals by status"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value="all">All Statuses</option>
                        {DEAL_STATUSES.map((s) => (
                            <option key={s} value={s} className="capitalize">
                                {s.charAt(0).toUpperCase() + s.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-3">
                    {!loading && deals.length > 0 && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                            <span>Page Total:</span>
                            <strong className="font-bold text-emerald-700">
                                {currency(deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0))}
                            </strong>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={() => fetchDeals()}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                        Refresh
                    </button>
                </div>
            </div>

            {error && (
                <div role="alert" className="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <span className="inline-flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
                    <button type="button" onClick={() => fetchDeals()} className="rounded border border-rose-200 bg-white px-3 py-1 text-xs font-medium text-rose-700">Retry</button>
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {loading ? (
                    <div role="status" className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                        <p className="mt-3 text-sm font-medium">Loading deals...</p>
                    </div>
                ) : deals.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Briefcase className="h-10 w-10 text-slate-400" />
                        <h3 className="mt-3 text-base font-semibold text-slate-900">No deals found</h3>
                        <p className="mt-1 text-sm text-slate-500">Add a deal linked to a customer to start tracking revenue.</p>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    <tr>
                                        <th className="px-6 py-3.5">Deal</th>
                                        <th className="px-6 py-3.5">Customer</th>
                                        <th className="px-6 py-3.5">Value</th>
                                        <th className="px-6 py-3.5">Stage</th>
                                        <th className="px-6 py-3.5">Expected Close</th>
                                        <th className="px-6 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {deals.map((deal) => (
                                        <tr key={deal._id} className="hover:bg-slate-50/80">
                                            <td className="px-6 py-4 font-medium text-slate-900">{deal.title}</td>
                                            <td className="px-6 py-4">
                                                {deal.customer?._id ? (
                                                    <Link to={`/customers/${deal.customer._id}`} className="text-indigo-700 hover:underline">
                                                        {deal.customer.fullName}
                                                    </Link>
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-0.5 text-sm font-bold text-emerald-700">
                                                    {currency(deal.value)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <select
                                                    value={deal.status}
                                                    onChange={(e) => handleInlineStatus(deal._id, e.target.value)}
                                                    aria-label={`Status for ${deal.title}`}
                                                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium capitalize text-slate-700 outline-none focus:border-indigo-500"
                                                >
                                                    {DEAL_STATUSES.map((s) => (
                                                        <option key={s} value={s}>
                                                            {s.charAt(0).toUpperCase() + s.slice(1)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">{formatDate(deal.expectedCloseDate)}</td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setModalMode("edit");
                                                            setEditingDeal(deal);
                                                            setModalOpen(true);
                                                        }}
                                                        aria-label={`Edit ${deal.title}`}
                                                        className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeletingDeal(deal)}
                                                        aria-label={`Delete ${deal.title}`}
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

            <DealModal
                isOpen={modalOpen}
                mode={modalMode}
                initialDeal={editingDeal}
                customers={customers}
                onClose={() => setModalOpen(false)}
                onSubmit={handleSubmit}
            />

            <ConfirmDialog
                isOpen={Boolean(deletingDeal)}
                title="Delete Deal"
                description={`Permanently delete "${deletingDeal?.title || "this deal"}"?`}
                confirmLabel="Delete Deal"
                loading={deleteLoading}
                onCancel={() => setDeletingDeal(null)}
                onConfirm={handleConfirmDelete}
            />
        </Layout>
    );
}
