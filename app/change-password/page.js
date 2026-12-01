"use client";

import { useRouter } from "next/navigation";
import PasswordForm from "@/components/PasswordForm";
import { LogoFull } from "@/components/shared/Logo";

export default function ChangePasswordPage() {
    const router = useRouter();
    return (
        <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
            <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-8">
                <div className="flex justify-center"><LogoFull /></div>
                <h1 className="mt-6 text-center text-lg font-semibold text-foreground">Choose a new password</h1>
                <p className="mt-1 mb-6 text-center text-sm text-muted-foreground">You need to do this before you continue.</p>
                <PasswordForm onDone={() => router.replace("/dashboard")} />
            </div>
        </main>
    );
}
