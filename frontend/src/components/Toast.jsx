import { createContext, useContext, useState, useCallback, useRef } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const idRef = useRef(1);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const showToast = useCallback(
        (message, type = "info", duration = 4000) => {
            const id = idRef.current++;
            setToasts((prev) => [...prev, { id, message, type }]);

            if (duration > 0) {
                setTimeout(() => {
                    dismiss(id);
                }, duration);
            }
        },
        [dismiss]
    );

    const toast = {
        success: (msg, duration) => showToast(msg, "success", duration),
        error: (msg, duration) => showToast(msg, "error", duration),
        info: (msg, duration) => showToast(msg, "info", duration),
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="true"
                className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
            >
                {toasts.map((item) => {
                    const styles =
                        item.type === "success"
                            ? "border-emerald-200 bg-white text-slate-900"
                            : item.type === "error"
                            ? "border-rose-200 bg-white text-slate-900"
                            : "border-indigo-200 bg-white text-slate-900";

                    const Icon =
                        item.type === "success"
                            ? CheckCircle2
                            : item.type === "error"
                            ? AlertCircle
                            : Info;

                    const iconColor =
                        item.type === "success"
                            ? "text-emerald-600"
                            : item.type === "error"
                            ? "text-rose-600"
                            : "text-indigo-600";

                    return (
                        <div
                            key={item.id}
                            role="status"
                            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${styles}`}
                        >
                            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
                            <p className="flex-1 text-sm font-medium text-slate-800">
                                {item.message}
                            </p>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                aria-label="Dismiss notification"
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return context;
}
