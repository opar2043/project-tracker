"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import { errorMessage, today } from "@/lib/format";

// Loads `path` on mount, when the path changes, and whenever reload() is called.
// `withDate` sends the user's local date, resolved at request time.
export function useFetch(path, { withDate = false } = {}) {
    const [state, setState] = useState({ path: null, data: null, error: null });
    const [version, setVersion] = useState(0);

    useEffect(() => {
        let cancelled = false;
        api.get(path, { params: withDate ? { date: today() } : undefined })
            .then(({ data }) => { if (!cancelled) setState({ path, data, error: null }); })
            .catch((error) => {
                if (!cancelled) setState({ path, data: null, error: errorMessage(error), status: error.response?.status });
            });
        return () => { cancelled = true; };
    }, [path, withDate, version]);

    const reload = useCallback(() => setVersion((v) => v + 1), []);
    const current = state.path === path;
    return {
        data: current ? state.data : null,
        error: current ? state.error : null,
        status: current ? state.status : undefined,
        loading: !current,
        reload,
    };
}
