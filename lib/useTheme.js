"use client";

import { useSyncExternalStore } from "react";
import { isDark, subscribeTheme } from "@/lib/theme";

// "light" during server rendering, then the real theme.
export function useTheme() {
  return useSyncExternalStore(subscribeTheme, isDark, () => false) ? "dark" : "light";
}
