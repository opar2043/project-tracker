"use client";

import { Toaster } from "sonner";
import { useTheme } from "@/lib/useTheme";

export function AppToaster() {
    return <Toaster richColors position="bottom-right" theme={useTheme()} toastOptions={{ style: { fontFamily: "inherit" } }} />;
}
