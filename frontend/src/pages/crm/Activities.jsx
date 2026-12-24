import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    Activity as ActivityIcon,
    Phone,
    Mail,
    Calendar,
    FileText,
    CheckSquare,
    RefreshCw,
} from "lucide-react";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import ActivityModal from "../../components/crm/ActivityModal";
import { useToast } from "../../components/Toast";
import { useDebounce } from "../../hooks/useDebounce";
import {
    activityApi,
    customerApi,
    extractErrorMessage,
    extractFieldErrors,
    isRequestCanceled,
} from "../../services/api";

const formatDate = (value) => {
    if (!value) return "—";
    try {
        return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
    } catch {
        return "—";
    }
};

const iconForType = (type) => {
    switch (type) {
        case "call":
            return Phone;
        case "email":
            return Mail;
        case "meeting":
            return Calendar;
        case "task":
            return CheckSquare;
        default:
            return FileText;
    }
};

export default function Activities() {
    const toast = useToast();

    const [activities, setActivities] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalRecords: 0, pageSize: 10 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 250);
    const [typeFilter, setTypeFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [editingActivity, setEditingActivity] = useState(null);
    const [deletingActivity, setDeletingActivity] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const queryParams = useMemo(
        () => ({
            page,
            limit,
            sortBy: "activityDate",
            order: "desc",
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
            ...(typeFilter !== "all" ? { type: typeFilter } : {}),
        }),
        [page, limit, debouncedSearch, typeFilter]
    );

    const fetchActivities = useCallback(
        async (signal) => {
            setLoading(true);
            setError("");
            try {
                const { data } = await activityApi.getAll(queryParams, signal);
                setActivities(Array.isArray(data?.data) ? data.data : []);
                if (data?.pagination) setPagination(data.pagination);
            } catch (err) {
                if (isRequestCanceled(err)) return;
                setError(extractErrorMessage(err, "Unable to fetch activities."));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [queryParams]
    );

    useEffect(() => {
        const controller = new AbortController();
        fetchActivities(controller.signal);
        return () => controller.abort();
    }, [fetchActivities]);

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
            if (modalMode === "edit" && editingActivity) {
                const { data } = await activityApi.update(editingActivity._id, payload);
                toast.success(data?.message || "Activity updated.");
            } else {
                const { data } = await activityApi.create(payload);
                toast.success(data?.message || "Activity logged.");
            }
            setModalOpen(false);
            await fetchActivities();
            return {};
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to save activity."));
            return { errors: extractFieldErrors(err) };
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingActivity) return;
        setDeleteLoading(true);
        try {
            await activityApi.remove(deletingActivity._id);
            toast.success("Activity deleted.");
            setDeletingActivity(null);
            await fetchActivities();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete activity."));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Layout
            title="Activities"
            subtitle="Log calls, emails, meetings, notes, and tasks linked to customers"
            actions={
                <button
                    type="button"
                    onClick={() => {
                        setModalMode("create");
                        setEditingActivity(null);
                        setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    Log Activity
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
                            placeholder="Search activities..."
                            aria-label="Search activities"
                            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                    <select
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            setPage(1);
                        }}
                        aria-label="Filter activities by type"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    >
                        <option value="all">All Types</option>
                        <option value="call">Call</option>
                        <option value="email">Email</option>
                        <option value="meeting">Meeting</option>
                        <option value="note">Note</option>
                        <option value="task">Task</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => fetchActivities()}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                    Refresh
                </button>
            </div>

            {error && (
                <div role="alert" className="mb-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <span className="inline-flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
                    <button type="button" onClick={() => fetchActivities()} className="rounded border border-rose-200 bg-white px-3 py-1 text-xs font-medium text-rose-700">Retry</button>
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {loading ? (
                    <div role="status" className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                        <p className="mt-3 text-sm font-medium">Loading activities...</p>
                    </div>
                ) : activities.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <ActivityIcon className="h-10 w-10 text-slate-400" />
                        <h3 className="mt-3 text-base font-semibold text-slate-900">No activities found</h3>
                        <p className="mt-1 text-sm text-slate-500">Log a call, meeting, email, or note for a customer.</p>
                    </div>
                ) : (
                    <>
                        <ul className="divide-y divide-slate-100">
                            {activities.map((act) => {
                                const Icon = iconForType(act.type);
                                return (
                                    <li key={act._id} className="flex items-start justify-between gap-4 px-6 py-4 hover:bg-slate-50/70">
                                        <div className="flex min-w-0 items-start gap-3.5">
                                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="font-medium text-slate-900">{act.title}</p>
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                                                        {act.type}
                                                    </span>
                                                </div>
                                                {act.description && (
                                                    <p className="mt-1 text-sm text-slate-600">{act.description}</p>
                                                )}
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Customer:{" "}
                                                    {act.customer?._id ? (
                                                        <Link to={`/customers/${act.customer._id}`} className="font-medium text-indigo-600 hover:underline">
                                                            {act.customer.fullName}
                                                        </Link>
                                                    ) : (
                                                        "—"
                                                    )}{" "}
                                                    · {formatDate(act.activityDate)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="inline-flex shrink-0 items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setModalMode("edit");
                                                    setEditingActivity(act);
                                                    setModalOpen(true);
                                                }}
                                                aria-label={`Edit ${act.title}`}
                                                className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeletingActivity(act)}
                                                aria-label={`Delete ${act.title}`}
                                                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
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

            <ActivityModal
                isOpen={modalOpen}
                mode={modalMode}
                initialActivity={editingActivity}
                customers={customers}
                onClose={() => setModalOpen(false)}
                onSubmit={handleSubmit}
            />

            <ConfirmDialog
                isOpen={Boolean(deletingActivity)}
                title="Delete Activity"
                description={`Delete "${deletingActivity?.title || "this activity"}"?`}
                confirmLabel="Delete Activity"
                loading={deleteLoading}
                onCancel={() => setDeletingActivity(null)}
                onConfirm={handleConfirmDelete}
            />
        </Layout>
    );
}
