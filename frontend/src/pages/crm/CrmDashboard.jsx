import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Contact,
    Building2,
    Briefcase,
    DollarSign,
    ArrowRight,
    Loader2,
    AlertCircle,
    RefreshCw,
    Activity as ActivityIcon,
    Phone,
    Mail,
    Calendar,
    FileText,
    CheckSquare,
} from "lucide-react";
import Layout from "../../components/Layout";
import { crmApi, extractErrorMessage, isRequestCanceled } from "../../services/api";

const currency = (value = 0) =>
    new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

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

const activityIcon = (type) => {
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

const statusBadge = (status) => {
    const map = {
        new: "bg-slate-100 text-slate-700",
        qualified: "bg-sky-50 text-sky-700",
        proposal: "bg-indigo-50 text-indigo-700",
        negotiation: "bg-amber-50 text-amber-700",
        won: "bg-emerald-50 text-emerald-700",
        lost: "bg-rose-50 text-rose-700",
    };
    return map[status] || "bg-slate-100 text-slate-700";
};

export default function CrmDashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadStats = useCallback(async (signal) => {
        setLoading(true);
        setError("");
        try {
            const { data } = await crmApi.getStats(signal);
            setStats(data?.data || null);
        } catch (err) {
            if (isRequestCanceled(err)) return;
            setError(extractErrorMessage(err, "Unable to load CRM dashboard metrics."));
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        loadStats(controller.signal);
        return () => controller.abort();
    }, [loadStats]);

    const cards = [
        {
            label: "Total Customers",
            value: stats?.totalCustomers ?? 0,
            helper: "Active CRM contacts",
            icon: Contact,
            tone: "bg-indigo-50 text-indigo-600",
            to: "/customers",
        },
        {
            label: "Total Companies",
            value: stats?.totalCompanies ?? 0,
            helper: "Organization records",
            icon: Building2,
            tone: "bg-sky-50 text-sky-600",
            to: "/companies",
        },
        {
            label: "Active Deals",
            value: stats?.activeDeals ?? 0,
            helper: `${currency(stats?.activeDealValue)} open pipeline`,
            icon: Briefcase,
            tone: "bg-amber-50 text-amber-600",
            to: "/deals",
        },
        {
            label: "Total Deal Value",
            value: currency(stats?.totalDealValue),
            helper: `${currency(stats?.wonDealValue)} closed won`,
            icon: DollarSign,
            tone: "bg-white/20 text-white",
            to: "/deals",
            featured: true,
        },
    ];

    return (
        <Layout
            title="CRM Overview"
            subtitle="Live pipeline metrics, relationships, and recent activity from MongoDB"
            actions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => loadStats()}
                        disabled={loading}
                        aria-label="Refresh CRM overview"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <Link
                        to="/customers"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                    >
                        <span>View Customers</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            }
        >
            {error && (
                <div
                    role="alert"
                    className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => loadStats()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </button>
                </div>
            )}

            {/* KPI Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map(({ label, value, helper, icon: Icon, tone, to, featured }) => (
                    <Link
                        key={label}
                        to={to}
                        className={`group rounded-2xl border p-5 transition ${
                            featured
                                ? "border-emerald-600 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md ring-1 ring-emerald-500/30 hover:from-emerald-500 hover:to-teal-600 hover:shadow-lg"
                                : "border-slate-200 bg-white shadow-xs hover:border-indigo-200 hover:shadow-sm"
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <p
                                className={`text-sm font-medium ${
                                    featured ? "text-emerald-50" : "text-slate-500"
                                }`}
                            >
                                {label}
                            </p>
                            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
                                <Icon className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="mt-3">
                            {loading ? (
                                <div
                                    className={`h-8 w-24 animate-pulse rounded ${
                                        featured ? "bg-white/25" : "bg-slate-200"
                                    }`}
                                />
                            ) : (
                                <p
                                    className={`text-3xl font-bold tracking-tight ${
                                        featured ? "text-white" : "text-slate-900"
                                    }`}
                                >
                                    {value}
                                </p>
                            )}
                        </div>
                        <p
                            className={`mt-1 text-xs ${
                                featured
                                    ? "font-medium text-emerald-100"
                                    : "text-slate-500 group-hover:text-indigo-600"
                            }`}
                        >
                            {loading ? "Loading..." : helper}
                        </p>
                    </Link>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                {/* Recent Deals */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-3">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">Recent Deals</h2>
                            <p className="text-xs text-slate-500">Latest sales opportunities linked to customers</p>
                        </div>
                        <Link
                            to="/deals"
                            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                            All deals <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {loading ? (
                        <div role="status" className="flex flex-col items-center justify-center py-14 text-slate-500">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                            <p className="mt-2 text-sm">Loading deals...</p>
                        </div>
                    ) : !stats?.recentDeals?.length ? (
                        <div className="py-14 text-center text-sm text-slate-500">
                            No deals recorded yet. Create one in the Deals module.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    <tr>
                                        <th className="px-6 py-3">Deal</th>
                                        <th className="px-6 py-3">Value</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3">Close Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {stats.recentDeals.map((deal) => (
                                        <tr key={deal._id} className="hover:bg-slate-50/70">
                                            <td className="px-6 py-3.5">
                                                <p className="font-medium text-slate-900">{deal.title}</p>
                                                <p className="text-xs text-slate-500">
                                                    {deal.customer?._id ? (
                                                        <Link to={`/customers/${deal.customer._id}`} className="hover:text-indigo-600 hover:underline">
                                                            {deal.customer.fullName}
                                                        </Link>
                                                    ) : (
                                                        "Unassigned"
                                                    )}
                                                </p>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-sm font-semibold text-emerald-700">
                                                    {currency(deal.value)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusBadge(deal.status)}`}>
                                                    {deal.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-3.5 text-slate-500">
                                                {formatDate(deal.expectedCloseDate)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Recent Activities */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
                    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                        <div className="flex items-center gap-2">
                            <ActivityIcon className="h-4 w-4 text-indigo-600" />
                            <h2 className="text-base font-semibold text-slate-900">Recent Activities</h2>
                        </div>
                        <Link
                            to="/activities"
                            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                            View all <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-14 text-slate-500">
                            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                            <p className="mt-2 text-sm">Loading activities...</p>
                        </div>
                    ) : !stats?.recentActivities?.length ? (
                        <div className="py-14 text-center text-sm text-slate-500">
                            No activities logged yet.
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {stats.recentActivities.map((act) => {
                                const Icon = activityIcon(act.type);
                                return (
                                    <li key={act._id} className="flex items-start gap-3 px-6 py-3.5">
                                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                                            <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-900">
                                                {act.title}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {act.customer?._id ? (
                                                    <Link to={`/customers/${act.customer._id}`} className="font-medium text-indigo-600 hover:underline">
                                                        {act.customer.fullName}
                                                    </Link>
                                                ) : (
                                                    "Customer"
                                                )}{" "}
                                                · <span className="capitalize">{act.type}</span> · {formatDate(act.activityDate)}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </Layout>
    );
}
