import axios from "axios";

const api = axios.create({ baseURL: "/api", withCredentials: true });

api.interceptors.response.use(
  (response) => {
    // Lets the sidebar counts refresh after a change.
    // Not for auth calls: refreshing after logout would race the redirect.
    if (response.config.method !== "get" && !response.config.url.startsWith("/auth/") && typeof window !== "undefined")
      window.dispatchEvent(new Event("pt:changed"));
    return response;
  },
  (error) => {
    if (
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      !window.location.pathname.startsWith("/login")
    ) {
      // Full reload on purpose: it drops the expired session's cached data.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }
    if (
      error.response?.data?.code === "PASSWORD_CHANGE_REQUIRED" &&
      typeof window !== "undefined" &&
      window.location.pathname !== "/change-password"
    ) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/change-password";
    }
    return Promise.reject(error);
  },
);

export default api;
