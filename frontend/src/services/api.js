import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

api.interceptors.response.use(
    (response) => response,
    (error) => {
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

export const extractErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
    if (error.response?.data?.message) {
        return error.response.data.message;
    }
    if (error.message === "Network Error") {
        return "Unable to reach the server. Please verify the backend is running.";
    }
    return fallback;
};

export const extractFieldErrors = (error) => {
    if (error.response?.data?.errors && typeof error.response.data.errors === "object") {
        return error.response.data.errors;
    }
    return {};
};

export default api;
