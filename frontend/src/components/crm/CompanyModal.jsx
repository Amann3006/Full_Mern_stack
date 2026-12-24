import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

const URL_REGEX = /^$|^https?:\/\/[^\s$.?#].[^\s]*$/i;

export default function CompanyModal({
    isOpen,
    mode = "create",
    initialCompany,
    onClose,
    onSubmit,
}) {
    const [form, setForm] = useState({ name: "", industry: "", website: "", address: "" });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        if (mode === "edit" && initialCompany) {
            setForm({
                name: initialCompany.name || "",
                industry: initialCompany.industry || "",
                website: initialCompany.website || "",
                address: initialCompany.address || "",
            });
        } else {
            setForm({ name: "", industry: "", website: "", address: "" });
        }
        setErrors({});
    }, [isOpen, mode, initialCompany]);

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
        if (!form.name.trim()) next.name = "Company name is required";
        if (!form.industry.trim()) next.industry = "Industry is required";
        if (form.website.trim() && !URL_REGEX.test(form.website.trim())) {
            next.website = "Must start with http:// or https://";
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
        if (Object.keys(clientErrors).length) {
            setErrors(clientErrors);
            return;
        }
        setSubmitting(true);
        try {
            const result = await onSubmit({
                name: form.name.trim(),
                industry: form.industry.trim(),
                website: form.website.trim(),
                address: form.address.trim(),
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
            aria-labelledby="company-modal-title"
        >
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2 id="company-modal-title" className="text-lg font-semibold text-slate-900">
                        {mode === "edit" ? "Edit Company" : "Add New Company"}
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
                        <label htmlFor="compName" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Company Name
                        </label>
                        <input
                            id="compName"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="e.g. Acme Cloud Inc."
                            className={inputClass("name")}
                        />
                        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="compIndustry" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Industry
                            </label>
                            <input
                                id="compIndustry"
                                name="industry"
                                type="text"
                                value={form.industry}
                                onChange={handleChange}
                                placeholder="e.g. SaaS, FinTech"
                                className={inputClass("industry")}
                            />
                            {errors.industry && <p className="mt-1 text-xs text-rose-600">{errors.industry}</p>}
                        </div>

                        <div>
                            <label htmlFor="compWebsite" className="mb-1.5 block text-sm font-medium text-slate-700">
                                Website (optional)
                            </label>
                            <input
                                id="compWebsite"
                                name="website"
                                type="url"
                                value={form.website}
                                onChange={handleChange}
                                placeholder="https://example.com"
                                className={inputClass("website")}
                            />
                            {errors.website && <p className="mt-1 text-xs text-rose-600">{errors.website}</p>}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="compAddress" className="mb-1.5 block text-sm font-medium text-slate-700">
                            Address (optional)
                        </label>
                        <input
                            id="compAddress"
                            name="address"
                            type="text"
                            value={form.address}
                            onChange={handleChange}
                            placeholder="120 Market St, San Francisco"
                            className={inputClass("address")}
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
                            <span>{mode === "edit" ? "Save Changes" : "Create Company"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
