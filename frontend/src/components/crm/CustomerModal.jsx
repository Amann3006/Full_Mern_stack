import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

export default function CustomerModal({
    isOpen,
    mode = "create",
    initialCustomer,
    companies = [],
    onClose,
    onSubmit,
}) {
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        phone: "",
        company: "",
        status: "active",
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (mode === "edit" && initialCustomer) {
            setForm({
                fullName: initialCustomer.fullName || "",
                email: initialCustomer.email || "",
                phone: initialCustomer.phone || "",
                company:
                    typeof initialCustomer.company === "object"
                        ? initialCustomer.company?._id || ""
                        : initialCustomer.company || "",
                status: initialCustomer.status || "active",
            });
        } else {
            setForm({
                fullName: "",
                email: "",
                phone: "",
                company: "",
                status: "active",
            });
        }
        setErrors({});
    }, [isOpen, mode, initialCustomer]);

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
        const next = {};
        if (!form.fullName.trim()) {
            next.fullName = "Full name is required";
        } else if (form.fullName.trim().length < 2) {
            next.fullName = "Full name must be at least 2 characters";
        }
        if (!form.email.trim()) {
            next.email = "Email is required";
        } else if (!EMAIL_REGEX.test(form.email.trim())) {
            next.email = "Please provide a valid email address";
        }
        if (!form.phone.trim()) {
            next.phone = "Phone number is required";
        } else if (!PHONE_REGEX.test(form.phone.trim())) {
            next.phone = "Please provide a valid phone number";
        }
        return next;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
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
            const result = await onSubmit({
                fullName: form.fullName.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                company: form.company || null,
                status: form.status,
            });
            if (result?.errors) setErrors(result.errors);
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass = (field) =>
        `w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
            errors[field]
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
        }`;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-modal-title"
        >
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h2 id="customer-modal-title" className="text-lg font-semibold text-slate-900">
                            {mode === "edit" ? "Edit Customer" : "Add New Customer"}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {mode === "edit"
                                ? "Update customer details and company association."
                                : "Create a CRM customer record with optional company link."}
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
                    <div>
                        <label htmlFor="custFullName" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Full Name
                        </label>
                        <input
                            id="custFullName"
                            name="fullName"
                            type="text"
                            value={form.fullName}
                            onChange={handleChange}
                            placeholder="e.g. John Carter"
                            className={inputClass("fullName")}
                        />
                        {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="custEmail" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Email Address
                            </label>
                            <input
                                id="custEmail"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="john@company.com"
                                className={inputClass("email")}
                            />
                            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                        </div>

                        <div>
                            <label htmlFor="custPhone" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Phone Number
                            </label>
                            <input
                                id="custPhone"
                                name="phone"
                                type="tel"
                                value={form.phone}
                                onChange={handleChange}
                                placeholder="+1 555-010-2000"
                                className={inputClass("phone")}
                            />
                            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="custCompany" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Company
                            </label>
                            <select
                                id="custCompany"
                                name="company"
                                value={form.company}
                                onChange={handleChange}
                                className={`${inputClass("company")} bg-white`}
                            >
                                <option value="">No company assigned</option>
                                {companies.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            {errors.company && <p className="mt-1 text-xs text-rose-600">{errors.company}</p>}
                        </div>

                        <div>
                            <label htmlFor="custStatus" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Status
                            </label>
                            <select
                                id="custStatus"
                                name="status"
                                value={form.status}
                                onChange={handleChange}
                                className={`${inputClass("status")} bg-white`}
                            >
                                <option value="lead">Lead</option>
                                <option value="prospect">Prospect</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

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
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                            <span>{mode === "edit" ? "Save Changes" : "Create Customer"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
