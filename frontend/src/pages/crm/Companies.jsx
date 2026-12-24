import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    Building2,
    ExternalLink,
    RefreshCw,
} from "lucide-react";
import Layout from "../../components/Layout";
import Pagination from "../../components/Pagination";
import ConfirmDialog from "../../components/ConfirmDialog";
import CompanyModal from "../../components/crm/CompanyModal";
import { useToast } from "../../components/Toast";
import { useDebounce } from "../../hooks/useDebounce";
import {
    companyApi,
    extractErrorMessage,
    extractFieldErrors,
    isRequestCanceled,
} from "../../services/api";

export default function Companies() {
    const toast = useToast();

    const [companies, setCompanies] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalRecords: 0, pageSize: 10 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 250);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [editingCompany, setEditingCompany] = useState(null);
    const [deletingCompany, setDeletingCompany] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const queryParams = useMemo(
        () => ({
            page,
            limit,
            sortBy: "createdAt",
            order: "desc",
            ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
        }),
        [page, limit, debouncedSearch]
    );

    const fetchCompanies = useCallback(
        async (signal) => {
            setLoading(true);
            setError("");
            try {
                const { data } = await companyApi.getAll(queryParams, signal);
                setCompanies(Array.isArray(data?.data) ? data.data : []);
                if (data?.pagination) setPagination(data.pagination);
            } catch (err) {
                if (isRequestCanceled(err)) return;
                setError(extractErrorMessage(err, "Unable to fetch companies."));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [queryParams]
    );

    useEffect(() => {
        const controller = new AbortController();
        fetchCompanies(controller.signal);
        return () => controller.abort();
    }, [fetchCompanies]);

    const handleSubmit = async (payload) => {
        try {
            if (modalMode === "edit" && editingCompany) {
                const { data } = await companyApi.update(editingCompany._id, payload);
                toast.success(data?.message || "Company updated successfully.");
            } else {
                const { data } = await companyApi.create(payload);
                toast.success(data?.message || "Company created successfully.");
            }
            setModalOpen(false);
            await fetchCompanies();
            return {};
        } catch (err) {
            const fieldErrors = extractFieldErrors(err);
            const message = extractErrorMessage(err, "Failed to save company.");
            toast.error(message);
            if (err?.response?.status === 409 && !fieldErrors.name) {
                return { errors: { name: message } };
            }
            return { errors: fieldErrors };
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingCompany) return;
        setDeleteLoading(true);
        try {
            const { data } = await companyApi.remove(deletingCompany._id);
            toast.success(data?.message || "Company deleted.");
            setDeletingCompany(null);
            await fetchCompanies();
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete company."));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Layout
            title="Companies"
            subtitle="Manage organizations and inspect associated CRM customers"
            actions={
                <button
                    type="button"
                    onClick={() => {
                        setModalMode("create");
                        setEditingCompany(null);
                        setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    Add Company
                </button>
            }
        >
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search companies or industries..."
                        aria-label="Search companies"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                </div>
                <button
                    type="button"
                    onClick={() => fetchCompanies()}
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
                    <button type="button" onClick={() => fetchCompanies()} className="rounded bg-white px-3 py-1 text-xs font-medium text-rose-700 border border-rose-200">Retry</button>
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {loading ? (
                    <div role="status" className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                        <p className="mt-3 text-sm font-medium">Loading companies...</p>
                    </div>
                ) : companies.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Building2 className="h-10 w-10 text-slate-400" />
                        <h3 className="mt-3 text-base font-semibold text-slate-900">No companies found</h3>
                        <p className="mt-1 text-sm text-slate-500">Create a company to link CRM customers.</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
                            {companies.map((comp) => (
                                <div key={comp._id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-5">
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-base font-semibold text-slate-900">{comp.name}</h3>
                                                <span className="mt-1 inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                                                    {comp.industry}
                                                </span>
                                            </div>
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setModalMode("edit");
                                                        setEditingCompany(comp);
                                                        setModalOpen(true);
                                                    }}
                                                    aria-label={`Edit ${comp.name}`}
                                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingCompany(comp)}
                                                    aria-label={`Delete ${comp.name}`}
                                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {comp.address && <p className="mt-3 text-xs text-slate-600">{comp.address}</p>}
                                        {comp.website && (
                                            <a
                                                href={comp.website}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                                            >
                                                {comp.website}
                                                <ExternalLink className="h-3 w-3" />
                                            </a>
                                        )}
                                    </div>

                                    <div className="mt-4 border-t border-slate-200/70 pt-3">
                                        <p className="text-xs font-semibold text-slate-500 uppercase">
                                            Associated Customers ({comp.customers?.length || 0})
                                        </p>
                                        {!comp.customers?.length ? (
                                            <p className="mt-1 text-xs text-slate-400">None assigned yet</p>
                                        ) : (
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {comp.customers.slice(0, 5).map((cu) => (
                                                    <Link
                                                        key={cu._id}
                                                        to={`/customers/${cu._id}`}
                                                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                                                    >
                                                        {cu.fullName}
                                                    </Link>
                                                ))}
                                                {comp.customers.length > 5 && (
                                                    <span className="text-xs text-slate-500">+{comp.customers.length - 5} more</span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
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

            <CompanyModal
                isOpen={modalOpen}
                mode={modalMode}
                initialCompany={editingCompany}
                onClose={() => setModalOpen(false)}
                onSubmit={handleSubmit}
            />

            <ConfirmDialog
                isOpen={Boolean(deletingCompany)}
                title="Delete Company"
                description={`Delete ${deletingCompany?.name || "this company"}? Associated customers will remain intact with their company unassigned.`}
                confirmLabel="Delete Company"
                loading={deleteLoading}
                onCancel={() => setDeletingCompany(null)}
                onConfirm={handleConfirmDelete}
            />
        </Layout>
    );
}
