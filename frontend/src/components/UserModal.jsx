import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UserModal({ isOpen, mode = "create", initialUser, onClose, onSubmit }) {
    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        age: "",
        role: "user",
        isActive: true,
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (mode === "edit" && initialUser) {
                setForm({
                    firstName: initialUser.firstName || "",
                    lastName: initialUser.lastName || "",
                    email: initialUser.email || "",
                    age: initialUser.age !== undefined && initialUser.age !== null ? String(initialUser.age) : "",
                    role: initialUser.role || "user",
                    isActive: initialUser.isActive !== false,
                });
            } else {
                setForm({
                    firstName: "",
                    lastName: "",
                    email: "",
                    age: "",
                    role: "user",
                    isActive: true,
                });
            }
            setErrors({});
        }
    }, [isOpen, mode, initialUser]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const validate = () => {
        const nextErrors = {};
        if (!form.firstName.trim()) {
            nextErrors.firstName = "First name is required";
        }
        if (!form.lastName.trim()) {
            nextErrors.lastName = "Last name is required";
        }
        if (!form.email.trim()) {
            nextErrors.email = "Email is required";
        } else if (!EMAIL_REGEX.test(form.email.trim())) {
            nextErrors.email = "Please provide a valid email address";
        }
        if (form.age === "" || form.age === null) {
            nextErrors.age = "Age is required";
        } else {
            const num = Number(form.age);
            if (Number.isNaN(num) || num < 18 || num > 100) {
                nextErrors.age = "Age must be between 18 and 100";
            }
        }
        return nextErrors;
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const clientErrors = validate();
        if (Object.keys(clientErrors).length > 0) {
            setErrors(clientErrors);
            return;
        }

        setSubmitting(true);
        try {
            const serverResult = await onSubmit({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim().toLowerCase(),
                age: Number(form.age),
                role: form.role,
                isActive: form.isActive,
            });
            if (serverResult?.errors && Object.keys(serverResult.errors).length > 0) {
                setErrors(serverResult.errors);
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
        >
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h2 id="user-modal-title" className="text-lg font-semibold text-slate-900">
                            {mode === "edit" ? "Edit User" : "Add New User"}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {mode === "edit"
                                ? "Update user details. Changes are validated on the server."
                                : "Create a new record in the MongoDB users collection."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-slate-700">
                                First Name
                            </label>
                            <input
                                id="firstName"
                                name="firstName"
                                type="text"
                                value={form.firstName}
                                onChange={handleChange}
                                placeholder="e.g. Aarav"
                                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                    errors.firstName
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                                }`}
                            />
                            {errors.firstName && (
                                <p className="mt-1 text-xs text-rose-600">{errors.firstName}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Last Name
                            </label>
                            <input
                                id="lastName"
                                name="lastName"
                                type="text"
                                value={form.lastName}
                                onChange={handleChange}
                                placeholder="e.g. Sharma"
                                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                    errors.lastName
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                                }`}
                            />
                            {errors.lastName && (
                                <p className="mt-1 text-xs text-rose-600">{errors.lastName}</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="userEmail" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Email Address
                        </label>
                        <input
                            id="userEmail"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="aarav@example.com"
                            className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                errors.email
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                    : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                            }`}
                        />
                        {errors.email && (
                            <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="age" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Age
                            </label>
                            <input
                                id="age"
                                name="age"
                                type="number"
                                min={18}
                                max={100}
                                value={form.age}
                                onChange={handleChange}
                                placeholder="25"
                                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                    errors.age
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                                }`}
                            />
                            {errors.age && (
                                <p className="mt-1 text-xs text-rose-600">{errors.age}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Role
                            </label>
                            <select
                                id="role"
                                name="role"
                                value={form.role}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                            >
                                <option value="user">User</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>
                    </div>

                    <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700">
                        <input
                            type="checkbox"
                            name="isActive"
                            checked={form.isActive}
                            onChange={handleChange}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>Account is active</span>
                    </label>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                            <span>{mode === "edit" ? "Save Changes" : "Create User"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
