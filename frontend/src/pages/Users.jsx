import { useState, useEffect, useCallback } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    Users as UsersIcon,
    RefreshCw,
} from "lucide-react";
import Layout from "../components/Layout";
import UserModal from "../components/UserModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import api, { extractErrorMessage, extractFieldErrors } from "../services/api";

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

export default function Users() {
    const toast = useToast();
    const { user: currentUser, setUser: setCurrentUser } = useAuth();

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [editingUser, setEditingUser] = useState(null);

    const [deletingUser, setDeletingUser] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchUsers = useCallback(async (query = "") => {
        setLoading(true);
        setError("");
        try {
            const params = query.trim() ? { search: query.trim() } : {};
            const { data } = await api.get("/users", { params });
            setUsers(Array.isArray(data?.data) ? data.data : []);
        } catch (err) {
            setError(extractErrorMessage(err, "Unable to fetch users."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchUsers(search);
        }, 250);
        return () => clearTimeout(timer);
    }, [search, fetchUsers]);

    const openCreateModal = () => {
        setModalMode("create");
        setEditingUser(null);
        setModalOpen(true);
    };

    const openEditModal = (target) => {
        setModalMode("edit");
        setEditingUser(target);
        setModalOpen(true);
    };

    const handleModalSubmit = async (payload) => {
        try {
            if (modalMode === "edit" && editingUser) {
                const { data } = await api.put(`/users/${editingUser._id}`, payload);
                const updated = data?.data;
                setUsers((prev) =>
                    prev.map((item) => (item._id === editingUser._id ? updated : item))
                );
                if (currentUser && currentUser._id === editingUser._id) {
                    setCurrentUser(updated);
                }
                toast.success(data?.message || "User updated successfully.");
            } else {
                const { data } = await api.post("/users", payload);
                if (data?.data) {
                    setUsers((prev) => [data.data, ...prev]);
                }
                toast.success(data?.message || "User created successfully.");
            }
            setModalOpen(false);
            return {};
        } catch (err) {
            const fieldErrors = extractFieldErrors(err);
            const message = extractErrorMessage(err, "Failed to save user.");
            toast.error(message);
            if (err.response?.status === 409 && !fieldErrors.email) {
                return { errors: { email: message } };
            }
            return { errors: fieldErrors };
        }
    };

    const handleConfirmDelete = async () => {
        if (!deletingUser) return;
        setDeleteLoading(true);
        try {
            const { data } = await api.delete(`/users/${deletingUser._id}`);
            setUsers((prev) => prev.filter((item) => item._id !== deletingUser._id));
            toast.success(data?.message || "User deleted successfully.");
            setDeletingUser(null);
        } catch (err) {
            toast.error(extractErrorMessage(err, "Failed to delete user."));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <Layout
            title="User Management"
            subtitle="Create, search, edit, and manage user records"
            actions={
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4" />
                    <span>Add User</span>
                </button>
            }
        >
            {/* Toolbar */}
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        aria-label="Search users"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-500">
                    <span>
                        Showing <strong className="font-semibold text-slate-800">{users.length}</strong>{" "}
                        {users.length === 1 ? "user" : "users"}
                    </span>
                    <button
                        type="button"
                        onClick={() => fetchUsers(search)}
                        aria-label="Refresh users"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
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
                        onClick={() => fetchUsers(search)}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Table card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
                        <p className="mt-3 text-sm font-medium">Loading users...</p>
                    </div>
                ) : users.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <UsersIcon className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 text-base font-semibold text-slate-900">
                            {search ? "No matching users" : "No users yet"}
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-slate-500">
                            {search
                                ? `No user matched "${search}". Try a different name or email address.`
                                : "Create your first user record to populate the dashboard."}
                        </p>
                        {!search && (
                            <button
                                type="button"
                                onClick={openCreateModal}
                                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add User
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                <tr>
                                    <th className="px-6 py-3.5">Full Name</th>
                                    <th className="px-6 py-3.5">Email</th>
                                    <th className="px-6 py-3.5">Age</th>
                                    <th className="px-6 py-3.5">Role</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5">Joined</th>
                                    <th className="px-6 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.map((item) => (
                                    <tr key={item._id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-6 py-4 font-medium text-slate-900">
                                            <div className="flex items-center gap-2">
                                                <span>
                                                    {item.fullName ||
                                                        `${item.firstName} ${item.lastName}`.trim()}
                                                </span>
                                                {currentUser?._id === item._id && (
                                                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                                        You
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">{item.email}</td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {item.age ?? "—"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                                                {item.role || "user"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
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
                                        <td className="px-6 py-4 text-slate-500">
                                            {formatDate(item.createdAt)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(item)}
                                                    aria-label={`Edit ${item.fullName || item.email}`}
                                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingUser(item)}
                                                    aria-label={`Delete ${item.fullName || item.email}`}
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
                )}
            </div>

            <UserModal
                isOpen={modalOpen}
                mode={modalMode}
                initialUser={editingUser}
                onClose={() => setModalOpen(false)}
                onSubmit={handleModalSubmit}
            />

            <ConfirmDialog
                isOpen={Boolean(deletingUser)}
                title="Delete User"
                description={`Are you sure you want to permanently remove ${
                    deletingUser?.fullName || deletingUser?.email || "this user"
                }? This action cannot be undone.`}
                confirmLabel="Delete User"
                loading={deleteLoading}
                onCancel={() => setDeletingUser(null)}
                onConfirm={handleConfirmDelete}
            />
        </Layout>
    );
}
