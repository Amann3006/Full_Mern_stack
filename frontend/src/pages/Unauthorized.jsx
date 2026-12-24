import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function Unauthorized() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                    <ShieldAlert className="h-7 w-7" />
                </div>

                <p className="mt-4 text-xs font-semibold tracking-wider text-rose-600 uppercase">
                    HTTP 401 · Access Denied
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    Unauthorized Access
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    You do not have a valid authentication session to view this resource. Please sign in with a valid account to continue.
                </p>

                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <Link
                        to="/login"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Return to Login</span>
                    </Link>
                    <Link
                        to="/signup"
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Create Account
                    </Link>
                </div>
            </div>
        </div>
    );
}
