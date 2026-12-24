import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api",
    withCredentials: true,
    timeout: 15000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isCancel(error) || error.code === "ERR_CANCELED") {
            return Promise.reject(error);
        }

        const status = error.response?.status;
        const requestUrl = error.config?.url || "";
        const isAuthEndpoint =
            requestUrl.includes("/auth/login") ||
            requestUrl.includes("/auth/signup") ||
            requestUrl.includes("/auth/me") ||
            requestUrl.includes("/auth/logout");

        if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
            unauthorizedHandler();
        }

        return Promise.reject(error);
    }
);

export const isRequestCanceled = (error) =>
    axios.isCancel(error) || error?.code === "ERR_CANCELED" || error?.name === "CanceledError";

export const extractErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
    if (error?.response?.data?.message) {
        return error.response.data.message;
    }
    if (error?.code === "ECONNABORTED") {
        return "Request timed out. Please try again.";
    }
    if (error?.message === "Network Error" || (!error?.response && error?.request)) {
        return "Unable to reach the server. Please verify the backend is running.";
    }
    return fallback;
};

export const extractFieldErrors = (error) => {
    if (error?.response?.data?.errors && typeof error.response.data.errors === "object") {
        return error.response.data.errors;
    }
    return {};
};

export const normalizeApiError = (error, fallback) => ({
    status: error?.response?.status ?? null,
    message: extractErrorMessage(error, fallback),
    fieldErrors: extractFieldErrors(error),
    isNetworkError: !error?.response && Boolean(error?.request),
});

/**
 * Centralized User API methods supporting AbortController signals for clean unmount handling.
 */
export const userApi = {
    getAll: (params = {}, signal) => api.get("/users", { params, signal }),
    getStats: (signal) => api.get("/users/stats", { signal }),
    getById: (id, signal) => api.get(`/users/${id}`, { signal }),
    create: (payload) => api.post("/users", payload),
    update: (id, payload) => api.put(`/users/${id}`, payload),
    patch: (id, payload) => api.patch(`/users/${id}`, payload),
    remove: (id) => api.delete(`/users/${id}`),
};

export const crmApi = {
    getStats: (signal) => api.get("/crm/stats", { signal }),
};

export const companyApi = {
    getAll: (params = {}, signal) => api.get("/companies", { params, signal }),
    getById: (id, signal) => api.get(`/companies/${id}`, { signal }),
    create: (payload) => api.post("/companies", payload),
    update: (id, payload) => api.put(`/companies/${id}`, payload),
    remove: (id) => api.delete(`/companies/${id}`),
};

export const customerApi = {
    getAll: (params = {}, signal) => api.get("/customers", { params, signal }),
    getById: (id, signal) => api.get(`/customers/${id}`, { signal }),
    create: (payload) => api.post("/customers", payload),
    update: (id, payload) => api.put(`/customers/${id}`, payload),
    patch: (id, payload) => api.patch(`/customers/${id}`, payload),
    remove: (id) => api.delete(`/customers/${id}`),
};

export const dealApi = {
    getAll: (params = {}, signal) => api.get("/deals", { params, signal }),
    create: (payload) => api.post("/deals", payload),
    update: (id, payload) => api.put(`/deals/${id}`, payload),
    patch: (id, payload) => api.patch(`/deals/${id}`, payload),
    remove: (id) => api.delete(`/deals/${id}`),
};

export const activityApi = {
    getAll: (params = {}, signal) => api.get("/activities", { params, signal }),
    create: (payload) => api.post("/activities", payload),
    update: (id, payload) => api.put(`/activities/${id}`, payload),
    remove: (id) => api.delete(`/activities/${id}`),
};

export default api;
