import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
    ArrowLeft,
    Mail,
    Calendar,
    ShieldCheck,
    KeyRound,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    RefreshCw,
    UserX,
    ToggleLeft,
    ToggleRight,
} from "lucide-react";
import Layout from "../components/Layout";
import UserModal from "../components/UserModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useUserDetails } from "../hooks/useUserDetails";
import { useUsers } from "../hooks/useUsers";
import { extractErrorMessage, extractFieldErrors } from "../services/api";

const formatDateTime = (dateString) => {
    if (!dateString) return "—";
    try {
        return new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(new Date(dateString));
    } catch {
        return "—";
    }
};

export default function UserDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const { user, setUser, loading, error, retry } = useUserDetails(id);
    const { updateUser, deleteUser } = useUsers();

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [togglingStatus, setTogglingStatus] = useState(false);

    const handleEditSubmit = async (payload) => {
        try {
            const data = await updateUser(id, payload);
            if (data?.data) {
                setUser(data.data);
            }
            toast.success(data?.message || "User updated successfully.");
            setEditOpen(false);
            return {};
        } catch (err) {
            const fieldErrors = extractFieldErrors(err);
            const message = extractErrorMessage(err, "Failed to update user.");
            toast.error(message);
            return { errors: fieldErrors };
        }
    };

    const handleToggleStatus = async () => {
        if (!user) return;
        setTogglingStatus(true);
        try {
            const nextStatus = !(user.isActive !== false);
            const data = await updateUser(id, { isActive: nextStatus }, { patch: true });
            if (data?.data) {
                setUser(data.data);
            }
            toast.success(`User marked as ${nextStatus ? "Active" : "Inactive"}.`);
        } catch (err) {
            toast.error(extractErrorMessage(err, "Unable to update account status."));
        } finally {
            setTogglingStatus(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setActionLoading(true);
        try {
            const data = await deleteUser(id);
            toast.success(data?.message || "User deleted successfully.");
            navigate("/users", { replace: true });
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete user."));
            setActionLoading(false);
            setDeleteOpen(false);
        }
    };

    const displayName = user
        ? user.fullName || `${user.firstName} ${user.lastName}`.trim()
        : "User Details";

    const initials = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");

    return (
        <Layout
            title={loading ? "Loading User..." : displayName}
            subtitle="Detailed account view synchronized via GET /api/users/:id"
            actions={
                <Link
                    to="/users"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Users</span>
                </Link>
            }
        >
            {loading ? (
                <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-24 text-slate-500 shadow-xs"
                >
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="mt-3 text-sm font-medium">Loading user details...</p>
                </div>
            ) : error ? (
                <div
                    role="alert"
                    className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs"
                >
                    <div
                        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                            error.status === 404
                                ? "bg-amber-100 text-amber-600"
                                : "bg-rose-100 text-rose-600"
                        }`}
                    >
                        {error.status === 404 ? (
                            <UserX className="h-7 w-7" />
                        ) : (
                            <AlertCircle className="h-7 w-7" />
                        )}
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-slate-900">
                        {error.status === 404 ? "User Not Found" : "Unable to Load User"}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600">{error.message}</p>
                    <div className="mt-6 flex items-center justify-center gap-3">
                        {error.status !== 404 && (
                            <button
                                type="button"
                                onClick={retry}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Retry
                            </button>
                        )}
                        <Link
                            to="/users"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Return to User List
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="flex flex-col items-center text-center">
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">
                                {initials}
                            </div>
                            <h2 className="mt-4 text-xl font-semibold text-slate-900">
                                {displayName}
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">{user.email}</p>
                            <div className="mt-4 flex items-center gap-2">
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                                    {user.role || "user"}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                                        user.isActive !== false
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-amber-50 text-amber-700"
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            user.isActive !== false ? "bg-emerald-500" : "bg-amber-500"
                                        }`}
                                    />
                                    {user.isActive !== false ? "Active" : "Inactive"}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                            <button
                                type="button"
                                onClick={handleToggleStatus}
                                disabled={togglingStatus}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                            >
                                {togglingStatus ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : user.isActive !== false ? (
                                    <ToggleRight className="h-4 w-4 text-emerald-600" />
                                ) : (
                                    <ToggleLeft className="h-4 w-4 text-amber-600" />
                                )}
                                <span>
                                    {user.isActive !== false ? "Deactivate Account" : "Activate Account"}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setEditOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                <Pencil className="h-4 w-4" />
                                <span>Edit User</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setDeleteOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                            >
                                <Trash2 className="h-4 w-4" />
                                <span>Delete User</span>
                            </button>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                            <div>
                                <h3 className="text-base font-semibold text-slate-900">
                                    Record Metadata
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Live document returned from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">GET /api/users/{id}</code>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={retry}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Refresh
                            </button>
                        </div>

                        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                                    First Name
                                </dt>
                                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {user.firstName || "—"}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                                    Last Name
                                </dt>
                                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {user.lastName || "—"}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                                    Email Address
                                </dt>
                                <dd className="mt-1.5 break-all text-sm font-semibold text-slate-900">
                                    {user.email}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    Age
                                </dt>
                                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {user.age ?? "Not specified"}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:col-span-2">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                                    MongoDB Document ID
                                </dt>
                                <dd className="mt-1.5 break-all font-mono text-xs font-semibold text-slate-900">
                                    {user._id}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    Created At
                                </dt>
                                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {formatDateTime(user.createdAt)}
                                </dd>
                            </div>
                            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    Last Updated
                                </dt>
                                <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                                    {formatDateTime(user.updatedAt)}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            )}

            <UserModal
                isOpen={editOpen}
                mode="edit"
                initialUser={user}
                onClose={() => setEditOpen(false)}
                onSubmit={handleEditSubmit}
            />

            <ConfirmDialog
                isOpen={deleteOpen}
                title="Delete User"
                description={`Are you sure you want to permanently remove ${displayName}? This action cannot be undone.`}
                confirmLabel="Delete User"
                loading={actionLoading}
                onCancel={() => setDeleteOpen(false)}
                onConfirm={handleDeleteConfirm}
            />
        </Layout>
    );
}
