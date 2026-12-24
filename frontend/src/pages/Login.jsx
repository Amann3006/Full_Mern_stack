import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { extractErrorMessage, extractFieldErrors } from "../services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
    const { login } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from?.pathname || "/dashboard";

    const [form, setForm] = useState({ email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const validate = () => {
        const nextErrors = {};
        if (!form.email.trim()) {
            nextErrors.email = "Email is required";
        } else if (!EMAIL_REGEX.test(form.email.trim())) {
            nextErrors.email = "Please enter a valid email address";
        }
        if (!form.password) {
            nextErrors.password = "Password is required";
        }
        return nextErrors;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: "" }));
        }
        if (formError) setFormError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        const clientErrors = validate();
        if (Object.keys(clientErrors).length > 0) {
            setErrors(clientErrors);
            return;
        }

        setSubmitting(true);
        try {
            const data = await login({
                email: form.email.trim().toLowerCase(),
                password: form.password,
            });
            toast.success(data?.message || "Welcome back!");
            navigate(redirectTo, { replace: true });
        } catch (error) {
            const fieldErrors = extractFieldErrors(error);
            if (Object.keys(fieldErrors).length > 0) {
                setErrors(fieldErrors);
            }
            setFormError(extractErrorMessage(error, "Invalid email or password"));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col lg:flex-row">
            {/* Left branding panel */}
            <div className="hidden bg-slate-900 px-12 py-14 text-white lg:flex lg:w-[44%] lg:flex-col lg:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-lg font-bold tracking-tight">UserHub</p>
                        <p className="text-xs text-slate-400">Day 3 · JWT Security Edition</p>
                    </div>
                </div>

                <div className="max-w-md space-y-5">
                    <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
                        HTTP-only Cookie JWT Sessions
                    </span>
                    <h2 className="text-3xl font-bold leading-tight tracking-tight">
                        Secure user management with verified Express middleware.
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-300">
                        Authenticate with bcrypt-hashed credentials, protect REST endpoints using reusable JWT guards, and manage users in real time from a unified React Context dashboard.
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
                    <div>
                        <p className="font-semibold text-white">bcrypt</p>
                        <p className="mt-0.5">Salted hashing</p>
                    </div>
                    <div>
                        <p className="font-semibold text-white">HttpOnly</p>
                        <p className="mt-0.5">XSS-safe cookies</p>
                    </div>
                    <div>
                        <p className="font-semibold text-white">JWT Guard</p>
                        <p className="mt-0.5">401 protection</p>
                    </div>
                </div>
            </div>

            {/* Right login form */}
            <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 px-4 py-12 sm:px-6">
                <div className="w-full max-w-md">
                    <div className="mb-8 flex items-center gap-2.5 lg:hidden">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <span className="text-lg font-bold text-slate-900">UserHub</span>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                        <div className="mb-6">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Sign in to your account
                            </h1>
                            <p className="mt-1.5 text-sm text-slate-500">
                                Enter your credentials to access the protected dashboard.
                            </p>
                        </div>

                        {formError && (
                            <div
                                role="alert"
                                className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                            >
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>{formError}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} noValidate className="space-y-4">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Email address
                                </label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        placeholder="you@example.com"
                                        className={`w-full rounded-lg border bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                            errors.email
                                                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                                        }`}
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="Enter your password"
                                        className={`w-full rounded-lg border bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                                            errors.password
                                                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                                : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-4 w-4" />
                                        ) : (
                                            <Eye className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
                            >
                                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                <span>{submitting ? "Signing in..." : "Sign in"}</span>
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-slate-600">
                            Don&apos;t have an account?{" "}
                            <Link
                                to="/signup"
                                className="font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                                Create one
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
