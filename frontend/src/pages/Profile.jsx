import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Mail,
    ShieldCheck,
    Calendar,
    KeyRound,
    LogOut,
    BadgeCheck,
    User as UserIcon,
} from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { useUsers } from "../hooks/useUsers";
import { useToast } from "../components/Toast";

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

export default function Profile() {
    const { user, logout } = useAuth();
    const { resetUserState } = useUsers();
    const toast = useToast();
    const navigate = useNavigate();
    const [loggingOut, setLoggingOut] = useState(false);

    const initials = (user?.fullName || user?.firstName || user?.email || "U")
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            resetUserState();
            toast.success("Logged out successfully.");
            navigate("/login", { replace: true });
        } finally {
            setLoggingOut(false);
        }
    };

    const details = [
        { label: "Full Name", value: user?.fullName || user?.firstName || "—", icon: UserIcon },
        { label: "Email Address", value: user?.email || "—", icon: Mail },
        { label: "Role", value: user?.role || "user", icon: BadgeCheck, capitalize: true },
        { label: "Account Status", value: user?.isActive !== false ? "Active" : "Inactive", icon: ShieldCheck },
        { label: "Age", value: user?.age ?? "Not specified", icon: Calendar },
        { label: "User ID", value: user?._id || user?.id || "—", icon: KeyRound, mono: true },
        { label: "Member Since", value: formatDateTime(user?.createdAt), icon: Calendar },
        { label: "Last Updated", value: formatDateTime(user?.updatedAt), icon: Calendar },
    ];

    return (
        <Layout
            title="User Profile"
            subtitle="Authenticated account details and session security"
        >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Identity card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <div className="flex flex-col items-center text-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">
                            {initials}
                        </div>
                        <h2 className="mt-4 text-xl font-semibold text-slate-900">
                            {user?.fullName || user?.firstName || "Authenticated User"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">{user?.email}</p>

                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-700">
                                {user?.role || "user"}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                {user?.isActive !== false ? "Active" : "Inactive"}
                            </span>
                        </div>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-5">
                        <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                            <p className="font-semibold text-slate-800">Session Security</p>
                            <p className="mt-1 leading-relaxed">
                                Authenticated via a signed JWT stored in an HTTP-only cookie. JavaScript cannot read the token directly, helping defend against XSS attacks.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                        >
                            <LogOut className="h-4 w-4" />
                            <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
                        </button>
                    </div>
                </div>

                {/* Account details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
                    <div className="border-b border-slate-100 pb-4">
                        <h3 className="text-base font-semibold text-slate-900">
                            Account Information
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Retrieved securely from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">GET /api/auth/me</code>. Passwords are never included in API responses.
                        </p>
                    </div>

                    <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {details.map(({ label, value, icon: Icon, capitalize, mono }) => (
                            <div
                                key={label}
                                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                            >
                                <dt className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Icon className="h-3.5 w-3.5 text-slate-400" />
                                    {label}
                                </dt>
                                <dd
                                    className={`mt-1.5 break-all text-sm font-semibold text-slate-900 ${
                                        capitalize ? "capitalize" : ""
                                    } ${mono ? "font-mono text-xs" : ""}`}
                                >
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </Layout>
    );
}
