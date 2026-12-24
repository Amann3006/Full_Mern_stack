import { createContext, useState, useCallback } from "react";
import { userApi, extractErrorMessage, isRequestCanceled } from "../services/api";

export const UserContext = createContext(null);

const INITIAL_STATS = {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    adminUsers: 0,
    recentUsers: [],
};

export function UserProvider({ children }) {
    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState(INITIAL_STATS);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [loadingStats, setLoadingStats] = useState(false);
    const [usersError, setUsersError] = useState("");
    const [statsError, setStatsError] = useState("");
    const [lastSyncedAt, setLastSyncedAt] = useState(null);

    const fetchUsers = useCallback(async (params = {}, signal) => {
        setLoadingUsers(true);
        setUsersError("");
        try {
            const { data } = await userApi.getAll(params, signal);
            const list = Array.isArray(data?.data) ? data.data : [];
            setUsers(list);
            setLastSyncedAt(new Date().toISOString());
            return list;
        } catch (err) {
            if (isRequestCanceled(err)) {
                return null;
            }
            const message = extractErrorMessage(err, "Unable to fetch users.");
            setUsersError(message);
            return null;
        } finally {
            if (!signal?.aborted) {
                setLoadingUsers(false);
            }
        }
    }, []);

    const fetchStats = useCallback(async (signal) => {
        setLoadingStats(true);
        setStatsError("");
        try {
            const { data } = await userApi.getStats(signal);
            const payload = data?.data || INITIAL_STATS;
            setStats({
                totalUsers: payload.totalUsers ?? 0,
                activeUsers: payload.activeUsers ?? 0,
                inactiveUsers: payload.inactiveUsers ?? 0,
                adminUsers: payload.adminUsers ?? 0,
                recentUsers: Array.isArray(payload.recentUsers) ? payload.recentUsers : [],
            });
            setLastSyncedAt(new Date().toISOString());
            return payload;
        } catch (err) {
            if (isRequestCanceled(err)) {
                return null;
            }
            const message = extractErrorMessage(err, "Failed to load dashboard statistics.");
            setStatsError(message);
            return null;
        } finally {
            if (!signal?.aborted) {
                setLoadingStats(false);
            }
        }
    }, []);

    const createUser = useCallback(async (payload) => {
        const { data } = await userApi.create(payload);
        const created = data?.data;
        if (created) {
            setUsers((prev) => [created, ...prev]);
            setStats((prev) => ({
                totalUsers: prev.totalUsers + 1,
                activeUsers: prev.activeUsers + (created.isActive !== false ? 1 : 0),
                inactiveUsers: prev.inactiveUsers + (created.isActive === false ? 1 : 0),
                adminUsers: prev.adminUsers + (created.role === "admin" ? 1 : 0),
                recentUsers: [created, ...prev.recentUsers].slice(0, 5),
            }));
            setLastSyncedAt(new Date().toISOString());
        }
        return data;
    }, []);

    const updateUser = useCallback(async (id, payload, { patch = false } = {}) => {
        const { data } = patch
            ? await userApi.patch(id, payload)
            : await userApi.update(id, payload);
        const updated = data?.data;
        if (updated) {
            setUsers((prev) => prev.map((item) => (item._id === id ? updated : item)));
            setStats((prev) => ({
                ...prev,
                recentUsers: prev.recentUsers.map((item) => (item._id === id ? updated : item)),
            }));
            setLastSyncedAt(new Date().toISOString());
        }
        return data;
    }, []);

    const deleteUser = useCallback(async (id) => {
        const { data } = await userApi.remove(id);
        setUsers((prev) => prev.filter((item) => item._id !== id));
        setStats((prev) => ({
            ...prev,
            recentUsers: prev.recentUsers.filter((item) => item._id !== id),
            totalUsers: Math.max(0, prev.totalUsers - 1),
        }));
        setLastSyncedAt(new Date().toISOString());
        return data;
    }, []);

    const resetUserState = useCallback(() => {
        setUsers([]);
        setStats(INITIAL_STATS);
        setUsersError("");
        setStatsError("");
        setLastSyncedAt(null);
    }, []);

    return (
        <UserContext.Provider
            value={{
                users,
                stats,
                loadingUsers,
                loadingStats,
                usersError,
                statsError,
                lastSyncedAt,
                fetchUsers,
                fetchStats,
                createUser,
                updateUser,
                deleteUser,
                resetUserState,
            }}
        >
            {children}
        </UserContext.Provider>
    );
}
