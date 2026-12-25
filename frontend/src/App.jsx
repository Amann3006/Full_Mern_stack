import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";
import { ToastProvider } from "./components/Toast";
import ProtectedRoute from "./routes/ProtectedRoute";

// Route-level code splitting with React.lazy for faster initial page load
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Users = lazy(() => import("./pages/Users"));
const UserDetails = lazy(() => import("./pages/UserDetails"));
const Profile = lazy(() => import("./pages/Profile"));
const CrmDashboard = lazy(() => import("./pages/crm/CrmDashboard"));
const Customers = lazy(() => import("./pages/crm/Customers"));
const CustomerDetails = lazy(() => import("./pages/crm/CustomerDetails"));
const Companies = lazy(() => import("./pages/crm/Companies"));
const Deals = lazy(() => import("./pages/crm/Deals"));
const Activities = lazy(() => import("./pages/crm/Activities"));

function PageLoader() {
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4"
        >
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="mt-3 text-sm font-medium text-slate-600">Loading view...</p>
        </div>
    );
}

function HomeRedirect() {
    const { isAuthenticated, loading } = useAuth();
    if (loading) return <PageLoader />;
    return <Navigate to={isAuthenticated ? "/crm" : "/login"} replace />;
}

export function AppRoutes() {
    return (
        <Suspense fallback={<PageLoader />}>
            <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                <Route
                    path="/crm"
                    element={
                        <ProtectedRoute>
                            <CrmDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/customers"
                    element={
                        <ProtectedRoute>
                            <Customers />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/customers/:id"
                    element={
                        <ProtectedRoute>
                            <CustomerDetails />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/companies"
                    element={
                        <ProtectedRoute>
                            <Companies />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/deals"
                    element={
                        <ProtectedRoute>
                            <Deals />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/activities"
                    element={
                        <ProtectedRoute>
                            <Activities />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/users"
                    element={
                        <ProtectedRoute>
                            <Users />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/users/:id"
                    element={
                        <ProtectedRoute>
                            <UserDetails />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Suspense>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ToastProvider>
                <AuthProvider>
                    <UserProvider>
                        <AppRoutes />
                    </UserProvider>
                </AuthProvider>
            </ToastProvider>
        </BrowserRouter>
    );
}
