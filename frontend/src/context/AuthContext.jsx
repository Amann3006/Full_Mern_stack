import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api, { setUnauthorizedHandler } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const checkSession = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await api.get("/auth/me");
            if (data?.success && data?.user) {
                setUser(data.user);
            } else {
                setUser(null);
            }
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkSession();
    }, [checkSession]);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            setUser(null);
        });
        return () => setUnauthorizedHandler(null);
    }, []);

    const login = useCallback(async (credentials) => {
        const { data } = await api.post("/auth/login", credentials);
        if (data?.user) {
            setUser(data.user);
        }
        return data;
    }, []);

    const signup = useCallback(async (payload) => {
        const { data } = await api.post("/auth/signup", payload);
        if (data?.user) {
            setUser(data.user);
        }
        return data;
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            setUser(null);
        }
    }, []);

    const value = {
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        signup,
        logout,
        checkSession,
        setUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
