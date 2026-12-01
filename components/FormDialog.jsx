"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/format";

// Mounts only while open, so every opening starts from fresh `initial` values.
function FormBody({ initial, onSubmit, onDone, submitLabel, extra, children }) {
    const [values, setValues] = useState(initial);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event?.target ? event.target.value : event }));

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            await onSubmit(values);
            onDone();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="grid gap-4">
            {children({ values, set })}
            {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
            <DialogFooter>
                {extra}
                <Button variant="outline" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
            </DialogFooter>
        </form>
    );
}

export default function FormDialog({ open, onOpenChange, title, description, ...form }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className={description ? undefined : "sr-only"}>{description || title}</DialogDescription>
                </DialogHeader>
                <FormBody {...form} onDone={() => onOpenChange(false)} />
            </DialogContent>
        </Dialog>
    );
}
