import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";
import { ToastProvider } from "./components/Toast";
import ProtectedRoute from "./routes/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import UserDetails from "./pages/UserDetails";
import Profile from "./pages/Profile";
import Unauthorized from "./pages/Unauthorized";
import CrmDashboard from "./pages/crm/CrmDashboard";
import Customers from "./pages/crm/Customers";
import CustomerDetails from "./pages/crm/CustomerDetails";
import Companies from "./pages/crm/Companies";
import Deals from "./pages/crm/Deals";
import Activities from "./pages/crm/Activities";

function HomeRedirect() {
    const { isAuthenticated, loading } = useAuth();
    if (loading) return null;
    return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
}

export function AppRoutes() {
    return (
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
