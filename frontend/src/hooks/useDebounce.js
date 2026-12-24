import { useState, useEffect } from "react";

/**
 * Delays updating a reactive value until the user pauses typing for `delay` ms.
 * Prevents excessive API requests while searching.
 */
export function useDebounce(value, delay = 250) {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => clearTimeout(timer);
    }, [value, delay]);

    return debouncedValue;
}
