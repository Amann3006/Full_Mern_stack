import { useState, useEffect, useCallback } from "react";
import { userApi, normalizeApiError, isRequestCanceled } from "../services/api";

/**
 * Fetches a single user by ID via useEffect with AbortController cleanup.
 * Handles loading, missing (404), network, and server error states cleanly.
 */
export function useUserDetails(userId) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const retry = useCallback(() => {
        setReloadKey((prev) => prev + 1);
    }, []);

    useEffect(() => {
        if (!userId) {
            setUser(null);
            setError({ status: 400, message: "No user ID provided." });
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        let active = true;

        const loadUser = async () => {
            setLoading(true);
            setError(null);
            try {
                const { data } = await userApi.getById(userId, controller.signal);
                if (!active) return;
                setUser(data?.data || null);
            } catch (err) {
                if (!active || isRequestCanceled(err)) return;
                setUser(null);
                setError(normalizeApiError(err, "Failed to load user details."));
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadUser();

        return () => {
            active = false;
            controller.abort();
        };
    }, [userId, reloadKey]);

    return { user, setUser, loading, error, retry };
}
