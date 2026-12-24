import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    UserCircle2,
    LogOut,
    ShieldCheck,
    Menu,
    X,
    Building2,
    Contact,
    Briefcase,
    Activity,
    BarChart3,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useUsers } from "../hooks/useUsers";
import { useToast } from "./Toast";

const crmNavItems = [
    { to: "/crm", label: "CRM Overview", icon: BarChart3 },
    { to: "/customers", label: "Customers", icon: Contact },
    { to: "/companies", label: "Companies", icon: Building2 },
    { to: "/deals", label: "Deals", icon: Briefcase },
    { to: "/activities", label: "Activities", icon: Activity },
];

const workspaceNavItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/users", label: "User Management", icon: Users },
    { to: "/profile", label: "My Profile", icon: UserCircle2 },
];

const getInitials = (user) => {
    const name = user?.fullName || user?.firstName || user?.email || "U";
    return name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("");
};

export default function Layout({ title, subtitle, actions, children }) {
    const { user, logout } = useAuth();
    const { resetUserState } = useUsers();
    const toast = useToast();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            resetUserState();
            toast.success("You have been logged out securely.");
            navigate("/login", { replace: true });
        } catch {
            toast.error("Failed to log out cleanly.");
        } finally {
            setLoggingOut(false);
        }
    };

    const sidebarContent = (
        <div className="flex h-full flex-col bg-white border-r border-slate-200">
            <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                    <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                    <p className="truncate text-sm font-bold tracking-tight text-slate-900">
                        UserHub
                    </p>
                    <p className="truncate text-xs text-slate-500">
                        JWT Auth Console
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                    className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
                <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    CRM
                </p>
                <div className="space-y-1">
                    {crmNavItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-indigo-50 text-indigo-700"
                                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                }`
                            }
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </div>

                <p className="mt-5 px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Workspace
                </p>
                <div className="space-y-1">
                    {workspaceNavItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-indigo-50 text-indigo-700"
                                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                }`
                            }
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </div>
            </nav>

            <div className="border-t border-slate-200 p-3">
                <div className="mb-2 flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                        {getInitials(user)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                            {user?.fullName || user?.firstName || "Authenticated User"}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                            {user?.email || ""}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                >
                    <LogOut className="h-4 w-4" />
                    <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-slate-50">
            {/* Desktop sidebar */}
            <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
                {sidebarContent}
            </aside>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="relative z-50 flex w-64 max-w-[80vw] flex-col">
                        {sidebarContent}
                    </div>
                </div>
            )}

            {/* Main content */}
            <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open navigation"
                            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <div className="min-w-0">
                            <h1 className="truncate text-lg font-semibold text-slate-900">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="hidden truncate text-xs text-slate-500 sm:block">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                        {actions}
                        <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 sm:flex">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            <span>Session Active</span>
                        </div>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
