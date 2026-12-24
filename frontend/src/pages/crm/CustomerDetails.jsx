import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Mail,
    Phone,
    Building2,
    Briefcase,
    Activity as ActivityIcon,
    Plus,
    Loader2,
    AlertCircle,
    RefreshCw,
    Trash2,
} from "lucide-react";
import Layout from "../../components/Layout";
import ConfirmDialog from "../../components/ConfirmDialog";
import DealModal from "../../components/crm/DealModal";
import ActivityModal from "../../components/crm/ActivityModal";
import { useToast } from "../../components/Toast";
import {
    customerApi,
    dealApi,
    activityApi,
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

export default function CustomerDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();

    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [dealModalOpen, setDealModalOpen] = useState(false);
    const [activityModalOpen, setActivityModalOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const loadCustomer = useCallback(
        async (signal) => {
            setLoading(true);
            setError("");
            try {
                const { data } = await customerApi.getById(id, signal);
                setCustomer(data?.data || null);
            } catch (err) {
                if (isRequestCanceled(err)) return;
                setError(extractErrorMessage(err, "Failed to load customer details."));
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [id]
    );

    useEffect(() => {
        const controller = new AbortController();
        loadCustomer(controller.signal);
        return () => controller.abort();
    }, [loadCustomer]);

    const handleCreateDeal = async (payload) => {
        try {
            await dealApi.create(payload);
            toast.success("Deal added to customer.");
            setDealModalOpen(false);
            await loadCustomer();
            return {};
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to add deal."));
            return { errors: extractFieldErrors(err) };
        }
    };

    const handleCreateActivity = async (payload) => {
        try {
            await activityApi.create(payload);
            toast.success("Activity logged.");
            setActivityModalOpen(false);
            await loadCustomer();
            return {};
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to log activity."));
            return { errors: extractFieldErrors(err) };
        }
    };

    const handleDeleteCustomer = async () => {
        setDeleteLoading(true);
        try {
            await customerApi.remove(id);
            toast.success("Customer deleted.");
            navigate("/customers", { replace: true });
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete customer."));
            setDeleteLoading(false);
            setDeleteOpen(false);
        }
    };

    return (
        <Layout
            title={loading ? "Loading Customer..." : customer?.fullName || "Customer Details"}
            subtitle={customer?.customerId ? `CRM ID: ${customer.customerId}` : "Customer profile, linked company, deals, and activities"}
            actions={
                <Link
                    to="/customers"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Customers
                </Link>
            }
        >
            {loading ? (
                <div role="status" className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-24 text-slate-500">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="mt-3 text-sm font-medium">Loading customer profile...</p>
                </div>
            ) : error || !customer ? (
                <div role="alert" className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
                    <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
                    <h2 className="mt-3 text-lg font-semibold text-slate-900">Unable to Load Customer</h2>
                    <p className="mt-1 text-sm text-slate-600">{error || "Customer not found"}</p>
                    <button
                        type="button"
                        onClick={() => loadCustomer()}
                        className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Retry
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left summary card */}
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div>
                            <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700">
                                {customer.status}
                            </span>
                            <h2 className="mt-3 text-xl font-semibold text-slate-900">{customer.fullName}</h2>
                            <p className="font-mono text-xs text-slate-400">{customer.customerId}</p>
                        </div>

                        <dl className="space-y-3 border-t border-slate-100 pt-4 text-sm">
                            <div className="flex items-center gap-2.5 text-slate-700">
                                <Mail className="h-4 w-4 text-slate-400" />
                                <span className="break-all">{customer.email}</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-slate-700">
                                <Phone className="h-4 w-4 text-slate-400" />
                                <span>{customer.phone}</span>
                            </div>
                            <div className="flex items-start gap-2.5 text-slate-700">
                                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                <div>
                                    {customer.company ? (
                                        <>
                                            <p className="font-medium text-slate-900">{customer.company.name}</p>
                                            <p className="text-xs text-slate-500">{customer.company.industry}</p>
                                        </>
                                    ) : (
                                        <span className="text-slate-400">No company assigned</span>
                                    )}
                                </div>
                            </div>
                        </dl>

                        <div className="space-y-2 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={() => setDealModalOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add Deal
                            </button>
                            <button
                                type="button"
                                onClick={() => setActivityModalOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                                <Plus className="h-4 w-4" />
                                Log Activity
                            </button>
                            <button
                                type="button"
                                onClick={() => setDeleteOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete Customer
                            </button>
                        </div>
                    </div>

                    {/* Right deals & activities */}
                    <div className="space-y-6 lg:col-span-2">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                            <div className="mb-4 flex items-center justify-between">
                                <h3 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900">
                                    <Briefcase className="h-4 w-4 text-indigo-600" />
                                    Associated Deals ({customer.deals?.length || 0})
                                </h3>
                            </div>
                            {!customer.deals?.length ? (
                                <p className="text-sm text-slate-500">No deals linked to this customer yet.</p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {customer.deals.map((deal) => (
                                        <div key={deal._id} className="flex items-center justify-between py-3 text-sm">
                                            <div>
                                                <p className="font-medium text-slate-900">{deal.title}</p>
                                                <p className="text-xs text-slate-500">Close: {formatDate(deal.expectedCloseDate)}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                                                    {currency(deal.value)}
                                                </p>
                                                <div className="mt-1">
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-700">
                                                        {deal.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                            <h3 className="mb-4 inline-flex items-center gap-2 text-base font-semibold text-slate-900">
                                <ActivityIcon className="h-4 w-4 text-indigo-600" />
                                Activity Timeline ({customer.activities?.length || 0})
                            </h3>
                            {!customer.activities?.length ? (
                                <p className="text-sm text-slate-500">No activities logged for this customer yet.</p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {customer.activities.map((act) => (
                                        <div key={act._id} className="py-3 text-sm">
                                            <div className="flex items-center justify-between gap-3">
                                                <p className="font-medium text-slate-900">{act.title}</p>
                                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-600">
                                                    {act.type}
                                                </span>
                                            </div>
                                            {act.description && (
                                                <p className="mt-1 text-xs text-slate-600">{act.description}</p>
                                            )}
                                            <p className="mt-1 text-[11px] text-slate-400">{formatDate(act.activityDate)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <DealModal
                isOpen={dealModalOpen}
                customers={customer ? [customer] : []}
                defaultCustomerId={customer?._id || ""}
                onClose={() => setDealModalOpen(false)}
                onSubmit={handleCreateDeal}
            />

            <ActivityModal
                isOpen={activityModalOpen}
                customers={customer ? [customer] : []}
                defaultCustomerId={customer?._id || ""}
                onClose={() => setActivityModalOpen(false)}
                onSubmit={handleCreateActivity}
            />

            <ConfirmDialog
                isOpen={deleteOpen}
                title="Delete Customer"
                description={`Permanently delete ${customer?.fullName || "this customer"} and all linked deals & activities?`}
                confirmLabel="Delete Customer"
                loading={deleteLoading}
                onCancel={() => setDeleteOpen(false)}
                onConfirm={handleDeleteCustomer}
            />
        </Layout>
    );
}
