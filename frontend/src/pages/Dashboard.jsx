import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    ArrowRight,
    Loader2,
    AlertCircle,
    RefreshCw,
} from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import api, { extractErrorMessage } from "../services/api";

const formatDate = (dateString) => {
    if (!dateString) return "—";
    try {
        return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        }).format(new Date(dateString));
    } catch {
        return "—";
    }
};

export default function Dashboard() {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const { data } = await api.get("/users");
            setUsers(Array.isArray(data?.data) ? data.data : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Failed to load dashboard statistics."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.isActive !== false).length;
    const inactiveUsers = totalUsers - activeUsers;
    const adminUsers = users.filter((u) => u.role === "admin").length;
    const recentUsers = users.slice(0, 5);

    const stats = [
        {
            label: "Total Users",
            value: totalUsers,
            helper: "Stored in MongoDB",
            icon: Users,
            tone: "bg-indigo-50 text-indigo-600",
        },
        {
            label: "Active Accounts",
            value: activeUsers,
            helper: totalUsers ? `${Math.round((activeUsers / totalUsers) * 100)}% of total` : "No records yet",
            icon: UserCheck,
            tone: "bg-emerald-50 text-emerald-600",
        },
        {
            label: "Inactive Accounts",
            value: inactiveUsers,
            helper: inactiveUsers === 0 ? "All accounts healthy" : "Awaiting review",
            icon: UserX,
            tone: "bg-amber-50 text-amber-600",
        },
        {
            label: "Admin Accounts",
            value: adminUsers,
            helper: "Elevated role access",
            icon: ShieldCheck,
            tone: "bg-slate-100 text-slate-700",
        },
    ];

    return (
        <Layout
            title="Dashboard"
            subtitle={`Welcome back, ${user?.fullName || user?.firstName || "User"}`}
            actions={
                <Link
                    to="/users"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
                >
                    <span>Manage Users</span>
                    <ArrowRight className="h-4 w-4" />
                </Link>
            }
        >
            {/* Welcome / session banner */}
            <div className="mb-6 rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            JWT Cookie Verified
                        </span>
                        <h2 className="mt-2.5 text-xl font-semibold text-slate-900">
                            Good to see you, {user?.fullName || user?.firstName || "User"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Your session is secured via an HTTP-only JWT cookie and verified by Express authentication middleware on every API request.
                        </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                        <Link
                            to="/profile"
                            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            View Profile
                        </Link>
                    </div>
                </div>
            </div>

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
                        onClick={fetchUsers}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </button>
                </div>
            )}

            {/* Stat cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(({ label, value, helper, icon: Icon, tone }) => (
                    <div
                        key={label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-slate-500">{label}</p>
                            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
                                <Icon className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            {loading ? (
                                <div className="h-8 w-14 animate-pulse rounded bg-slate-200" />
                            ) : (
                                <p className="text-3xl font-bold tracking-tight text-slate-900">
                                    {value}
                                </p>
                            )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{helper}</p>
                    </div>
                ))}
            </div>

            {/* Recent users overview */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900">
                            Recent Users
                        </h3>
                        <p className="text-xs text-slate-500">
                            Latest accounts returned from the protected <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">GET /api/users</code> endpoint
                        </p>
                    </div>
                    <Link
                        to="/users"
                        className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                    >
                        View all
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-14 text-slate-500">
                        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                        <p className="mt-2 text-sm">Loading users...</p>
                    </div>
                ) : recentUsers.length === 0 ? (
                    <div className="py-14 text-center">
                        <p className="text-sm font-medium text-slate-700">No users found</p>
                        <p className="mt-1 text-xs text-slate-500">
                            Head to User Management to add your first record.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                <tr>
                                    <th className="px-6 py-3">User</th>
                                    <th className="px-6 py-3">Age</th>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentUsers.map((item) => (
                                    <tr key={item._id} className="hover:bg-slate-50/70">
                                        <td className="px-6 py-3.5">
                                            <p className="font-medium text-slate-900">
                                                {item.fullName || `${item.firstName} ${item.lastName}`.trim()}
                                            </p>
                                            <p className="text-xs text-slate-500">{item.email}</p>
                                        </td>
                                        <td className="px-6 py-3.5 text-slate-600">
                                            {item.age ?? "—"}
                                        </td>
                                        <td className="px-6 py-3.5">
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                                                {item.role || "user"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3.5">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                    item.isActive !== false
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-amber-50 text-amber-700"
                                                }`}
                                            >
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        item.isActive !== false
                                                            ? "bg-emerald-500"
                                                            : "bg-amber-500"
                                                    }`}
                                                />
                                                {item.isActive !== false ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3.5 text-slate-500">
                                            {formatDate(item.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Layout>
    );
}
