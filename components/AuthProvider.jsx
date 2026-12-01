"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import api from "@/lib/api";
import { ADMIN_ROLE } from "@/lib/domain";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [state, setState] = useState({ user: null, loading: true, migrationPending: false });

    useEffect(() => {
        api.get("/auth/me")
            .then(({ data }) => setState({ user: data.user, loading: false, migrationPending: data.migrationPending }))
            .catch(() => setState({ user: null, loading: false, migrationPending: false }));
    }, []);

    const setUser = useCallback((user) => setState((s) => ({ ...s, user })), []);

    async function logout() {
        try {
            await api.post("/auth/logout");
        } catch {
            toast.error("Could not log out. Please try again.");
            return;
        }
        // Full reload on purpose: it drops every page's cached data for the next user.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/login";
    }

    return <AuthContext.Provider value={{ ...state, isAdmin: state.user?.role === ADMIN_ROLE, setUser, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    return useContext(AuthContext);
}
