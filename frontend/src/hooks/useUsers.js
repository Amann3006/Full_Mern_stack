import { useContext } from "react";
import { UserContext } from "../context/UserContext";

/**
 * Access synchronized user state, dashboard statistics, and CRUD helpers from UserContext.
 */
export function useUsers() {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useUsers must be used within a UserProvider");
    }
    return context;
}
