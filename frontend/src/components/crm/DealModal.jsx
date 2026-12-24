import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

const toDateInput = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
};

export default function DealModal({
    isOpen,
    mode = "create",
    initialDeal,
    customers = [],
    defaultCustomerId = "",
    onClose,
    onSubmit,
}) {
    const [form, setForm] = useState({
        title: "",
        value: "",
        customer: "",
        status: "new",
        expectedCloseDate: "",
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (mode === "edit" && initialDeal) {
            setForm({
                title: initialDeal.title || "",
                value: initialDeal.value !== undefined ? String(initialDeal.value) : "",
                customer:
                    typeof initialDeal.customer === "object"
                        ? initialDeal.customer?._id || ""
                        : initialDeal.customer || "",
                status: initialDeal.status || "new",
                expectedCloseDate: toDateInput(initialDeal.expectedCloseDate),
            });
        } else {
            setForm({
                title: "",
                value: "",
                customer: defaultCustomerId || "",
                status: "new",
                expectedCloseDate: "",
            });
        }
        setErrors({});
    }, [isOpen, mode, initialDeal, defaultCustomerId]);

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
        if (!form.title.trim()) next.title = "Deal title is required";
        if (form.value === "" || Number.isNaN(Number(form.value))) {
            next.value = "Deal value is required";
        } else if (Number(form.value) < 0) {
            next.value = "Deal value cannot be negative";
        }
        if (!form.customer) next.customer = "Please select a customer";
        if (!form.expectedCloseDate) next.expectedCloseDate = "Expected closing date is required";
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
                value: Number(form.value),
                customer: form.customer,
                status: form.status,
                expectedCloseDate: form.expectedCloseDate,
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
            aria-labelledby="deal-modal-title"
        >
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2 id="deal-modal-title" className="text-lg font-semibold text-slate-900">
                        {mode === "edit" ? "Edit Deal" : "Add New Deal"}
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
                        <label htmlFor="dealTitle" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Deal Title
                        </label>
                        <input
                            id="dealTitle"
                            name="title"
                            type="text"
                            value={form.title}
                            onChange={handleChange}
                            placeholder="e.g. Annual Enterprise License"
                            className={inputClass("title")}
                        />
                        {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="dealValue" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Deal Value (USD)
                            </label>
                            <input
                                id="dealValue"
                                name="value"
                                type="number"
                                min="0"
                                step="100"
                                value={form.value}
                                onChange={handleChange}
                                placeholder="25000"
                                className={inputClass("value")}
                            />
                            {errors.value && <p className="mt-1 text-xs text-rose-600">{errors.value}</p>}
                        </div>

                        <div>
                            <label htmlFor="dealCloseDate" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Expected Close Date
                            </label>
                            <input
                                id="dealCloseDate"
                                name="expectedCloseDate"
                                type="date"
                                value={form.expectedCloseDate}
                                onChange={handleChange}
                                className={inputClass("expectedCloseDate")}
                            />
                            {errors.expectedCloseDate && (
                                <p className="mt-1 text-xs text-rose-600">{errors.expectedCloseDate}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="dealCustomer" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Customer
                            </label>
                            <select
                                id="dealCustomer"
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
                            <label htmlFor="dealStatus" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Status
                            </label>
                            <select
                                id="dealStatus"
                                name="status"
                                value={form.status}
                                onChange={handleChange}
                                className={`${inputClass("status")} bg-white`}
                            >
                                <option value="new">New</option>
                                <option value="qualified">Qualified</option>
                                <option value="proposal">Proposal</option>
                                <option value="negotiation">Negotiation</option>
                                <option value="won">Won</option>
                                <option value="lost">Lost</option>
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
                            <span>{mode === "edit" ? "Save Changes" : "Create Deal"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
