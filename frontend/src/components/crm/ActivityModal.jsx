import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

const toDateInput = (value) => {
    const d = value ? new Date(value) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
    return d.toISOString().slice(0, 10);
};

export default function ActivityModal({
    isOpen,
    mode = "create",
    initialActivity,
    customers = [],
    defaultCustomerId = "",
    onClose,
    onSubmit,
}) {
    const [form, setForm] = useState({
        title: "",
        type: "call",
        description: "",
        customer: "",
        activityDate: toDateInput(),
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (mode === "edit" && initialActivity) {
            setForm({
                title: initialActivity.title || "",
                type: initialActivity.type || "note",
                description: initialActivity.description || "",
                customer:
                    typeof initialActivity.customer === "object"
                        ? initialActivity.customer?._id || ""
                        : initialActivity.customer || "",
                activityDate: toDateInput(initialActivity.activityDate),
            });
        } else {
            setForm({
                title: "",
                type: "call",
                description: "",
                customer: defaultCustomerId || "",
                activityDate: toDateInput(),
            });
        }
        setErrors({});
    }, [isOpen, mode, initialActivity, defaultCustomerId]);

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
        if (!form.title.trim()) next.title = "Activity title is required";
        if (!form.customer) next.customer = "Please select a customer";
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
        if (Object.keys(clientErrors).length) {
            setErrors(clientErrors);
            return;
        }
        setSubmitting(true);
        try {
            const result = await onSubmit({
                title: form.title.trim(),
                type: form.type,
                description: form.description.trim(),
                customer: form.customer,
                activityDate: form.activityDate,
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
            aria-labelledby="activity-modal-title"
        >
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2 id="activity-modal-title" className="text-lg font-semibold text-slate-900">
                        {mode === "edit" ? "Edit Activity" : "Log Activity"}
                    </h2>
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
                        <label htmlFor="actTitle" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Activity Title
                        </label>
                        <input
                            id="actTitle"
                            name="title"
                            type="text"
                            value={form.title}
                            onChange={handleChange}
                            placeholder="e.g. Follow-up discovery call"
                            className={inputClass("title")}
                        />
                        {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="actType" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Type
                            </label>
                            <select
                                id="actType"
                                name="type"
                                value={form.type}
                                onChange={handleChange}
                                className={`${inputClass("type")} bg-white`}
                            >
                                <option value="call">Call</option>
                                <option value="email">Email</option>
                                <option value="meeting">Meeting</option>
                                <option value="note">Note</option>
                                <option value="task">Task</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="actDate" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Activity Date
                            </label>
                            <input
                                id="actDate"
                                name="activityDate"
                                type="date"
                                value={form.activityDate}
                                onChange={handleChange}
                                className={inputClass("activityDate")}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="actCustomer" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Customer
                        </label>
                        <select
                            id="actCustomer"
                            name="customer"
                            value={form.customer}
                            onChange={handleChange}
                            className={`${inputClass("customer")} bg-white`}
                        >
                            <option value="">Select customer...</option>
                            {customers.map((c) => (
                                <option key={c._id} value={c._id}>
                                    {c.fullName}
                                </option>
                            ))}
                        </select>
                        {errors.customer && <p className="mt-1 text-xs text-rose-600">{errors.customer}</p>}
                    </div>

                    <div>
                        <label htmlFor="actDesc" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Description (optional)
                        </label>
                        <textarea
                            id="actDesc"
                            name="description"
                            rows={3}
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Key notes or next steps..."
                            className={inputClass("description")}
                        />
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
                            <span>{mode === "edit" ? "Save Changes" : "Log Activity"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
